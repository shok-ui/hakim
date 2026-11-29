import { Link } from 'react-router-dom';
import { useI18n } from '../i18n/index.jsx';
import { RatingStars } from './RatingStars.jsx';
import { specialtyLabel, cityLabel, doctorNameLabel } from '../utils/labels.js';

// Directory card for the live /api/doctors payload: the doctor document
// itself carries name, specialty (a plain string) and fee. Seeded doctors
// carry a local portrait; anything without one falls back to initials.
export function DoctorCard({ doctor }) {
  const { t } = useI18n();
  const name = doctorNameLabel(t, doctor.name) ?? 'Doctor';

  return (
    <Link to={`/doctors/${doctor._id}`} className="doctor-card">
      {doctor.photo ? (
        <img className="avatar avatar-photo" src={doctor.photo} alt={t('doctorPhotoAlt', { name })} loading="lazy" />
      ) : (
        <div className="avatar" data-accent={(doctor._id ?? '').slice(-1)}>
          {name
            .split(' ')
            .filter(Boolean)
            .slice(0, 2)
            .map((w) => w[0].toUpperCase())
            .join('')}
        </div>
      )}
      <div className="doctor-card-body">
        <h3>{name}</h3>
        <p className="muted">
          {specialtyLabel(t, doctor.specialty)} - {cityLabel(t, doctor.city)}
        </p>
        <p className="muted">{t('yearsOfPractice', { count: doctor.experienceYears })}</p>
        <div className="doctor-card-foot">
          <RatingStars value={doctor.ratingAvg} count={doctor.ratingCount} />
          <span className="fee">{t('feeAmount', { fee: doctor.fee })}</span>
        </div>
      </div>
    </Link>
  );
}
