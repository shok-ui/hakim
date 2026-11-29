import { Router } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import Doctor, { SPECIALTIES } from '../models/doctor.js';
import Appointment from '../models/appointment.js';
import { cached, bustPrefix } from '../services/cache.js';
import { slotsForDate } from '../services/slots.js';
import { isValidDateStr } from '../utils/dates.js';
import { matchSpecialties } from '../utils/symptoms.js';
import { asyncHandler, ApiError } from '../utils/errors.js';
import { validate } from '../middleware/validate.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

const CARD_PROJECTION =
  'name specialty city bio fee photo experienceYears clinicAddress ratingAvg ratingCount schedule';

const listQuerySchema = z.object({
  q: z.string().trim().max(80).optional(),
  specialty: z.enum(SPECIALTIES).optional(),
  city: z.string().trim().min(1).max(100).optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  sort: z.enum(['rating', 'fee_asc', 'fee_desc', 'experience']).default('rating'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(24).default(8)
});

const SORT_OPTIONS = {
  rating: { ratingAvg: -1, ratingCount: -1 },
  fee_asc: { fee: 1 },
  fee_desc: { fee: -1 },
  experience: { experienceYears: -1 }
};

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// GET /api/doctors - searchable, filterable, cached directory.
router.get(
  '/',
  validate({ query: listQuerySchema }),
  asyncHandler(async (req, res) => {
    const { q, specialty, city, minRating, sort, page, limit } = req.validatedQuery;

    const filter = { isActive: true };
    if (specialty) filter.specialty = specialty;
    if (city) filter.city = city;
    if (minRating) filter.ratingAvg = { $gte: minRating };
    if (q) filter.name = { $regex: escapeRegex(q), $options: 'i' };

    const cacheKey = `doctors:list:${JSON.stringify({ ...filter, sort, page, limit })}`;

    const result = await cached(cacheKey, 60, async () => {
      const [items, total] = await Promise.all([
        Doctor.find(filter)
          .sort(SORT_OPTIONS[sort])
          .skip((page - 1) * limit)
          .limit(limit)
          .select(CARD_PROJECTION)
          .lean(),
        Doctor.countDocuments(filter)
      ]);
      return { items, total };
    });

    res.json({
      items: result.items,
      total: result.total,
      page,
      pages: Math.max(1, Math.ceil(result.total / limit))
    });
  })
);

// GET /api/doctors/specialties - plain specialty strings for the client
// dropdowns. Must stay registered before /:id so "specialties" is never
// treated as a doctor id.
router.get('/specialties', (_req, res) => {
  res.json({ items: SPECIALTIES });
});

// GET /api/doctors/meta - filter options for the client dropdowns.
router.get(
  '/meta',
  asyncHandler(async (_req, res) => {
    const meta = await cached('doctors:meta', 300, async () => ({
      specialties: SPECIALTIES,
      cities: await Doctor.distinct('city')
    }));
    res.json(meta);
  })
);

// GET /api/doctors/recommend - symptom based doctor suggestion.
router.get(
  '/recommend',
  validate({ query: z.object({ symptom: z.string().trim().min(2).max(120) }) }),
  asyncHandler(async (req, res) => {
    const { symptom } = req.validatedQuery;
    const { matched, specialties } = matchSpecialties(symptom);

    const doctors = await Doctor.find({ isActive: true, specialty: { $in: specialties } })
      .sort({ ratingAvg: -1, ratingCount: -1 })
      .limit(6)
      .select(CARD_PROJECTION)
      .lean();

    res.json({ symptom, matched, specialties, doctors });
  })
);

// GET /api/doctors/me - the signed-in doctor's own profile (editor form).
// Must stay registered before GET /:id so "me" is never parsed as an id.
router.get(
  '/me',
  requireAuth,
  requireRole('doctor'),
  asyncHandler(async (req, res) => {
    const profile = await Doctor.findOne({ user: req.user.id });
    if (!profile) {
      throw new ApiError(
        404,
        'No doctor profile is linked to this account',
        undefined,
        'NO_DOCTOR_PROFILE'
      );
    }
    res.json({ doctor: profile.toJSON() });
  })
);

// PUT /api/doctors/me - self-service profile + schedule editor for the
// signed-in doctor. Only the mutable public fields are accepted; name,
// specialty and verification stay under admin control. Directory caches are
// busted so the update is visible on the public site immediately.
const scheduleInputSchema = z
  .object({
    workDays: z
      .array(z.number().int().min(0).max(6))
      .min(1)
      .max(7),
    startMinute: z.number().int().min(0).max(1439),
    endMinute: z.number().int().min(1).max(1440),
    slotMinutes: z.number().int().min(10).max(120)
  })
  .refine((s) => s.endMinute > s.startMinute, {
    message: 'endMinute must be after startMinute',
    path: ['endMinute']
  });

const updateDoctorSchema = z
  .object({
    bio: z.string().trim().max(1200).optional(),
    city: z.string().trim().min(1).max(100).optional(),
    fee: z.number().min(0).max(100_000).optional(),
    experienceYears: z.number().int().min(0).max(70).optional(),
    clinicAddress: z.string().trim().max(240).optional(),
    education: z
      .array(z.string().trim().min(1).max(160))
      .max(12)
      .optional(),
    schedule: scheduleInputSchema.optional()
  })
  .strict();

const DOCTOR_MUTABLE_FIELDS = [
  'bio',
  'city',
  'fee',
  'experienceYears',
  'clinicAddress',
  'education',
  'schedule'
];

router.put(
  '/me',
  requireAuth,
  requireRole('doctor'),
  validate({ body: updateDoctorSchema }),
  asyncHandler(async (req, res) => {
    const profile = await Doctor.findOne({ user: req.user.id });
    if (!profile) {
      throw new ApiError(
        404,
        'No doctor profile is linked to this account',
        undefined,
        'NO_DOCTOR_PROFILE'
      );
    }

    const body = req.body;
    for (const field of DOCTOR_MUTABLE_FIELDS) {
      if (body[field] !== undefined) profile[field] = body[field];
    }
    await profile.save();

    await Promise.all([
      bustPrefix('doctors:list:'),
      bustPrefix('doctors:detail:'),
      bustPrefix('doctors:meta')
    ]);

    res.json({ doctor: profile.toJSON() });
  })
);

// GET /api/doctors/:id/slots - bookable slots of one doctor for one date.
router.get(
  '/:id/slots',
  validate({ query: z.object({ date: z.string().min(1) }) }),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { date } = req.validatedQuery;

    if (!isValidDateStr(date)) {
      throw new ApiError(422, 'date must be an ISO calendar date (YYYY-MM-DD)', undefined, 'BAD_DATE_FORMAT');
    }

    const doctor = await Doctor.findById(id).lean();
    if (!doctor || !doctor.isActive) {
      throw new ApiError(404, 'Doctor not found', undefined, 'DOCTOR_NOT_FOUND');
    }

    const booked = await Appointment.find({ doctor: id, date, status: 'booked' })
      .select('startMinute')
      .lean();

    res.json({
      date,
      schedule: doctor.schedule,
      slots: slotsForDate({
        schedule: doctor.schedule,
        dateStr: date,
        bookedStartMinutes: booked.map((a) => a.startMinute)
      })
    });
  })
);

// GET /api/doctors/:id - full public profile.
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      throw new ApiError(404, 'Doctor not found', undefined, 'DOCTOR_NOT_FOUND');
    }

    const doctor = await cached(`doctors:detail:${id}`, 60, async () =>
      // isActive must be part of the projection: the guard below checks it,
      // and an omitted field would wrongly 404 every profile.
      Doctor.findById(id).select(`${CARD_PROJECTION} education verified isActive`).lean()
    );

    if (!doctor || !doctor.isActive) {
      throw new ApiError(404, 'Doctor not found', undefined, 'DOCTOR_NOT_FOUND');
    }

    res.json({ doctor });
  })
);

export default router;
