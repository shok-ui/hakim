import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { connectDb, disconnectDb } from '../config/db.js';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import User from '../models/user.js';
import Doctor from '../models/doctor.js';

// Idempotent development seed. Running it repeatedly updates the same
// documents instead of duplicating them, which makes it safe to use in
// demos, CI pipelines and local onboarding. seedAll() only touches the
// database through the existing mongoose connection; the CLI wrapper at
// the bottom owns connect/disconnect so the same function can also run
// inside the API process in in-memory MongoDB mode.
//
// The demo directory is intentionally Iranian: local names, cities and
// clinic addresses so the bilingual experience feels realistic. Portrait
// photos live in the client bundle under /images/doctors.

const ACCOUNT_PASSWORD = 'Hakim#12345';

const MON_FRI = [1, 2, 3, 4, 5];
const MON_SAT = [1, 2, 3, 4, 5, 6];

const DOCTOR_USERS = [
  { name: 'Dr. Sara Mohammadi', email: 'sara.mohammadi@hakim.health', specialty: 'Cardiology' },
  { name: 'Dr. Maryam Hosseini', email: 'maryam.hosseini@hakim.health', specialty: 'Pediatrics' },
  { name: 'Dr. Narges Salehi', email: 'narges.salehi@hakim.health', specialty: 'Dermatology' }
];

const DIRECTORY_DOCTORS = [
  {
    name: 'Dr. Reza Karimi',
    specialty: 'Neurology',
    city: 'Tehran',
    experienceYears: 14,
    fee: 130,
    photo: '/images/doctors/d12.jpg',
    clinicAddress: 'Valiasr Street, Mehr Medical Building, 3rd Floor',
    education: ['MD, Tehran University of Medical Sciences', 'Fellowship in Headache Medicine, Imam Khomeini Hospital'],
    bio: 'Neurologist focused on headache disorders, epilepsy and nerve pain. Believes clear explanations are half of the treatment.',
    schedule: { workDays: MON_FRI, startMinute: 570, endMinute: 1110, slotMinutes: 30 }
  },
  {
    name: 'Dr. Hamed Ahmadi',
    specialty: 'Orthopedics',
    city: 'Isfahan',
    experienceYears: 11,
    fee: 110,
    photo: '/images/doctors/d10.jpg',
    clinicAddress: 'Chaharbagh-e Bala, Kaveh Medical Complex, Unit 12',
    education: ['MD, Isfahan University of Medical Sciences', 'Fellowship in Sports Medicine'],
    bio: 'Sports injury and joint care specialist working with amateur runners and professional athletes alike.',
    schedule: { workDays: MON_SAT, startMinute: 540, endMinute: 1020, slotMinutes: 30 }
  },
  {
    name: 'Dr. Leila Sadeghi',
    specialty: 'Psychiatry',
    city: 'Tehran',
    experienceYears: 16,
    fee: 95,
    photo: '/images/doctors/d04.jpg',
    clinicAddress: 'Shariati Street, Niloofar Clinic, 2nd Floor',
    education: ['MD, Tehran University of Medical Sciences', 'Training in Cognitive Behavioral Therapy'],
    bio: 'Adult psychiatry with a focus on anxiety, depression and sleep disorders. First sessions are longer and unhurried.',
    schedule: { workDays: [2, 3, 4], startMinute: 600, endMinute: 1140, slotMinutes: 45 }
  },
  {
    name: 'Dr. Zahra Esfandiari',
    specialty: 'General Medicine',
    city: 'Karaj',
    experienceYears: 9,
    fee: 60,
    photo: '/images/doctors/d05.jpg',
    clinicAddress: 'Azadi Street, Niayesh Clinic, Ground Floor',
    education: ['MD, Alborz University of Medical Sciences', 'Family Medicine Certificate'],
    bio: 'Family physician who handles everyday illness, preventive checkups and long-term condition management.',
    schedule: { workDays: MON_SAT, startMinute: 510, endMinute: 1050, slotMinutes: 20 }
  },
  {
    name: 'Dr. Parisa Nabavi',
    specialty: 'Ophthalmology',
    city: 'Tabriz',
    experienceYears: 12,
    fee: 100,
    photo: '/images/doctors/d03.jpg',
    clinicAddress: 'Valiasr Avenue, Negar Medical Tower, 5th Floor',
    education: ['MD, Tabriz University of Medical Sciences', 'Fellowship in Retina Surgery'],
    bio: 'Eye specialist covering vision loss, dry eye, diabetes related eye care and routine screening.',
    schedule: { workDays: MON_FRI, startMinute: 540, endMinute: 960, slotMinutes: 30 }
  },
  {
    name: 'Dr. Amir Zare',
    specialty: 'ENT',
    city: 'Shiraz',
    experienceYears: 10,
    fee: 80,
    photo: '/images/doctors/d11.jpg',
    clinicAddress: 'Zand Street, Eram Medical Building, 2nd Floor',
    education: ['MD, Shiraz University of Medical Sciences', 'Fellowship in Sinus Surgery'],
    bio: 'Ear, nose and throat surgeon with a special interest in chronic sinusitis and pediatric ENT care.',
    schedule: { workDays: MON_FRI, startMinute: 540, endMinute: 1080, slotMinutes: 30 }
  },
  {
    name: 'Dr. Fatemeh Rahmani',
    specialty: 'Gynecology',
    city: 'Tehran',
    experienceYears: 15,
    fee: 120,
    photo: '/images/doctors/d07.jpg',
    clinicAddress: 'Mirdamad Boulevard, Banoo Medical Clinic, 4th Floor',
    education: ['MD, Tehran University of Medical Sciences', 'Residency in Obstetrics and Gynecology'],
    bio: 'Gynecologist supporting patients through pregnancy, contraception counselling and hormonal health.',
    schedule: { workDays: [1, 2, 3, 4], startMinute: 570, endMinute: 1080, slotMinutes: 30 }
  },
  {
    name: 'Dr. Arash Moradi',
    specialty: 'Endocrinology',
    city: 'Mashhad',
    experienceYears: 13,
    fee: 105,
    photo: '/images/doctors/d09.jpg',
    clinicAddress: 'Ahmadabad Boulevard, Salamat Medical Complex, Entrance B',
    education: ['MD, Mashhad University of Medical Sciences', 'Fellowship in Diabetes Care'],
    bio: 'Endocrinologist helping patients manage diabetes, thyroid disorders and metabolic health.',
    schedule: { workDays: MON_FRI, startMinute: 555, endMinute: 1035, slotMinutes: 30 }
  },
  {
    name: 'Dr. Sima Taheri',
    specialty: 'Dentistry',
    city: 'Isfahan',
    experienceYears: 8,
    fee: 70,
    photo: '/images/doctors/d08.jpg',
    clinicAddress: 'Sepehr Street, Novin Dental Clinic, 1st Floor',
    education: ['DDS, Isfahan University of Medical Sciences', 'Postgraduate Training in Endodontics'],
    bio: 'Dentist focused on painless root canal treatment, preventive care and honest treatment plans.',
    schedule: { workDays: MON_FRI, startMinute: 540, endMinute: 1140, slotMinutes: 40 }
  }
];

// Exactly two directory-only profiles start unverified so the admin panel
// has items in its verification queue on a fresh database.
const PENDING_DOCTOR_NAMES = ['Dr. Leila Sadeghi', 'Dr. Sima Taheri'];

const LINKED_DOCTORS = [
  {
    account: DOCTOR_USERS[0],
    directory: {
      name: 'Dr. Sara Mohammadi',
      specialty: 'Cardiology',
      city: 'Tehran',
      experienceYears: 18,
      fee: 150,
      photo: '/images/doctors/d01.jpg',
      clinicAddress: 'Vanak Square, HeartCare Centre, South Tower',
      education: ['MD, Tehran University of Medical Sciences', 'Residency in Cardiology, Tehran Heart Center'],
      bio: 'Cardiologist with 18 years of experience in preventive cardiology, arrhythmia care and heart failure follow-up.',
      schedule: { workDays: MON_FRI, startMinute: 540, endMinute: 1020, slotMinutes: 30 }
    }
  },
  {
    account: DOCTOR_USERS[1],
    directory: {
      name: 'Dr. Maryam Hosseini',
      specialty: 'Pediatrics',
      city: 'Mashhad',
      experienceYears: 12,
      fee: 90,
      photo: '/images/doctors/d06.jpg',
      clinicAddress: 'Sajjad Boulevard, LittleSteps Children Clinic',
      education: ['MD, Mashhad University of Medical Sciences', 'Residency in Pediatrics, Akbar Children Hospital'],
      bio: 'Pediatrician for newborns to teenagers: growth checks, vaccinations and same-day sick visits.',
      schedule: { workDays: MON_SAT, startMinute: 480, endMinute: 960, slotMinutes: 20 }
    }
  },
  {
    account: DOCTOR_USERS[2],
    directory: {
      name: 'Dr. Narges Salehi',
      specialty: 'Dermatology',
      city: 'Shiraz',
      experienceYears: 10,
      fee: 85,
      photo: '/images/doctors/d02.jpg',
      clinicAddress: 'Qasr-e Dasht Street, Pars Skin Clinic',
      education: ['MD, Shiraz University of Medical Sciences', 'Residency in Dermatology, Nemazee Hospital'],
      bio: 'Dermatologist treating acne, eczema, pigmentation and hair loss with evidence-based plans.',
      schedule: { workDays: MON_FRI, startMinute: 600, endMinute: 1140, slotMinutes: 30 }
    }
  }
];

async function upsertUser({ name, email, role }) {
  const passwordHash = await bcrypt.hash(ACCOUNT_PASSWORD, 10);
  return User.findOneAndUpdate(
    { email },
    { name, email, role, passwordHash },
    { new: true, upsert: true, setDefaultsOnInsert: true, runValidators: true }
  );
}

async function upsertDoctor(directory, linkedUserId) {
  const { name } = directory;
  // The moderation state is reset on every seed run so the verification
  // queue is always reproducible for demos.
  const verified = PENDING_DOCTOR_NAMES.includes(name) ? false : true;
  return Doctor.findOneAndUpdate(
    { name },
    { ...directory, verified, user: linkedUserId ?? null, isActive: true },
    { new: true, upsert: true, setDefaultsOnInsert: true, runValidators: true }
  );
}

// Populates the database with demo accounts and the doctor directory.
// Expects an open mongoose connection (see the CLI wrapper below and
// src/index.js for the two supported ways of getting there).
export async function seedAll() {
  const admin = await upsertUser({ name: 'Hakim Admin', email: 'admin@hakim.health', role: 'admin' });
  const patient = await upsertUser({ name: 'Demo Patient', email: 'patient@hakim.health', role: 'patient' });

  let doctorAccounts = 0;
  for (const entry of LINKED_DOCTORS) {
    const account = await upsertUser({ ...entry.account, role: 'doctor' });
    await upsertDoctor(entry.directory, account._id);
    doctorAccounts += 1;
  }

  for (const directory of DIRECTORY_DOCTORS) {
    await upsertDoctor(directory, null);
  }

  logger.info(
    {
      adminId: admin.id,
      patientId: patient.id,
      doctorAccounts,
      doctors: LINKED_DOCTORS.length + DIRECTORY_DOCTORS.length,
      pendingDoctors: PENDING_DOCTOR_NAMES.length
    },
    'seed complete'
  );
}

// CLI wrapper: `node src/seed/seed.js` (also `npm run seed`).
if (import.meta.url === new URL(process.argv[1], 'file://').href) {
  connectDb(env.mongoUri)
    .then(seedAll)
    .then(async () => {
      if (mongoose.connection.readyState !== 0) {
        await disconnectDb();
      }
    })
    .catch(async (error) => {
      logger.error({ err: error.message }, 'seed failed');
      if (mongoose.connection.readyState !== 0) {
        await disconnectDb();
      }
      process.exit(1);
    });
}
