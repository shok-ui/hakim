import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../i18n/index.jsx';
import { DoctorCard } from '../components/DoctorCard.jsx';
import { SpecialtyIcon } from '../components/SpecialtyIcon.jsx';
import { formatAppointmentWhen } from '../utils/format.js';
import { specialtyLabel, cityLabel, doctorNameLabel } from '../utils/labels.js';
import { RatingStars } from '../components/RatingStars.jsx';

// Inline feature icons keep the landing page dependency-free.
const FEATURE_ICONS = [
  // Shield check - verified doctors
  <svg key="shield" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    <path d="m9 12 2 2 4-4" />
  </svg>,
  // Clock - live availability
  <svg key="clock" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 3" />
  </svg>,
  // Lock - security and privacy
  <svg key="lock" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="4" y="11" width="16" height="9" rx="2" />
    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </svg>,
  // Bell - automatic reminders
  <svg key="bell" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.7 21a2 2 0 0 1-3.4 0" />
  </svg>
];

// Demo network of Iranian partner clinics shown on the landing page. Names,
// addresses and phone numbers are localized in both dictionaries; photos are
// bundled under public/images/clinics.
const CLINIC_SECTIONS = [1, 2, 3, 4];

const CHEVRON_LEFT = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m15 18-6-6 6-6" />
  </svg>
);
const CHEVRON_RIGHT = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m9 18 6-6-6-6" />
  </svg>
);
const PIN_ICON = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M20 10c0 6-8 11-8 11s-8-5-8-11a8 8 0 0 1 16 0z" />
    <circle cx="12" cy="10" r="3" />
  </svg>
);
const PHONE_ICON = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.9.5 2.8.7a2 2 0 0 1 1.7 2z" />
  </svg>
);
const GRAD_CAP_ICON = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M22 10 12 5 2 10l10 5 10-5z" />
    <path d="M6 12v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5" />
  </svg>
);

export function Home() {
  const { t, dateLocale, dir } = useI18n();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [specialties, setSpecialties] = useState([]);
  const [topDoctors, setTopDoctors] = useState([]);
  const [nextVisit, setNextVisit] = useState(null);
  const [form, setForm] = useState({ specialty: '', city: '' });
  const [symptom, setSymptom] = useState('');
  const [recommendation, setRecommendation] = useState(null);
  const [recommending, setRecommending] = useState(false);
  const catsRef = useRef(null);
  const storiesRef = useRef(null);

  useEffect(() => {
    (async () => {
      try {
        const [{ items }, { items: doctors }] = await Promise.all([
          api('/doctors/specialties'),
          api('/doctors', { query: { sort: 'rating', limit: 8 } })
        ]);
        setSpecialties(items);
        setTopDoctors(doctors);
      } catch {
        // The hero still renders without data.
      }
    })();
  }, []);

  // Logged-in patients get a persistent "your next visit" banner. Failures
  // are silent: the landing page works fine without it.
  useEffect(() => {
    if (user?.role !== 'patient') return undefined;
    let active = true;
    (async () => {
      try {
        const { items } = await api('/appointments/mine', { query: { when: 'upcoming' } });
        if (active) setNextVisit(items[0] ?? null);
      } catch {
        if (active) setNextVisit(null);
      }
    })();
    return () => {
      active = false;
    };
  }, [user]);

  const search = (e) => {
    e.preventDefault();
    navigate('/doctors', { state: { specialty: form.specialty, city: form.city } });
  };

  // Symptom-based specialty suggestion, powered by GET /api/doctors/recommend.
  // The server matches English phrases and their Persian aliases alike.
  const recommend = async (event) => {
    event.preventDefault();
    const query = symptom.trim();
    if (query.length < 2) return;
    setRecommending(true);
    try {
      setRecommendation(await api('/doctors/recommend', { query: { symptom: query } }));
    } catch {
      setRecommendation(null);
    } finally {
      setRecommending(false);
    }
  };

  // Scroll helpers stay direction-aware: in RTL the visual "forward"
  // direction is a negative scrollLeft delta in modern browsers.
  const scrollRow = (ref, forward) => {
    const node = ref.current;
    if (!node) return;
    const sign = dir === 'rtl' ? -1 : 1;
    node.scrollBy({ left: sign * (forward ? 1 : -1) * 280, behavior: 'smooth' });
  };

  const features = [1, 2, 3, 4].map((n) => ({
    icon: FEATURE_ICONS[n - 1],
    title: t(`feature${n}Title`),
    desc: t(`feature${n}Desc`)
  }));

  const faqs = [1, 2, 3, 4].map((n) => ({ q: t(`faq${n}Q`), a: t(`faq${n}A`) }));

  const storyDoctors = topDoctors.slice(0, 8);
  const featuredDoctors = topDoctors.slice(0, 3);
  // Short first name for story bubbles: strips the English or Persian
  // honorific before taking the given name. The Persian honorific appears
  // here as a match pattern only, mirroring the aliases in the symptom
  // matcher on the server.
  const shortName = (name) =>
    (name ?? '').replace(/^(dr\.?|دکتر)\s*/i, '').split(/\s+/)[0] || name;

  return (
    <div>
      <section className="hero">
        <div className="container hero-inner hero-two-col">
          <div className="hero-copy">
            <h1>{t('heroTitle')}</h1>
            <p>{t('heroSubtitle')}</p>
            <form className="hero-search" onSubmit={search}>
              <select
                value={form.specialty}
                onChange={(e) => setForm({ ...form, specialty: e.target.value })}
                aria-label={t('specialty')}
              >
                <option value="">{t('heroAllSpecialties')}</option>
                {specialties.map((s) => (
                  <option key={s} value={s}>
                    {specialtyLabel(t, s)}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder={t('city')}
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                aria-label={t('city')}
              />
              <button type="submit" className="btn btn-primary">
                {t('heroSearch')}
              </button>
            </form>
            <div className="hero-trust">
              <span className="hero-trust-item">{PIN_ICON}{t('heroTrustClinics')}</span>
              <span className="hero-trust-item">{t('heroTrustVerified')}</span>
              <span className="hero-trust-item">{t('heroTrustSupport')}</span>
            </div>
          </div>
          <div className="hero-visual" aria-hidden="true">
            <img src="/images/hero-team.jpg" alt="" loading="eager" />
          </div>
        </div>
      </section>

      {user?.role === 'patient' && nextVisit && (
        <section className="container">
          <div className="next-visit">
            <div className="next-visit-info">
              <span className="next-visit-label">{t('nextVisitLabel')}</span>
              <strong>
                {nextVisit.doctor ? doctorNameLabel(t, nextVisit.doctor.name) : ''}
                {nextVisit.doctor?.specialty ? ` - ${nextVisit.doctor.specialty}` : ''}
              </strong>
              <span className="muted">
                {formatAppointmentWhen(nextVisit, dateLocale)}
              </span>
            </div>
            <Link className="btn btn-primary" to="/appointments">
              {t('nextVisitManage')}
            </Link>
          </div>
        </section>
      )}

      <section className="container section stories-section">
        <div className="section-head">
          <h2>{t('storiesTitle')}</h2>
          <div className="slider-btns">
            <button type="button" className="slider-btn" onClick={() => scrollRow(storiesRef, false)} aria-label={t('scrollBack')}>
              {dir === 'rtl' ? CHEVRON_RIGHT : CHEVRON_LEFT}
            </button>
            <button type="button" className="slider-btn" onClick={() => scrollRow(storiesRef, true)} aria-label={t('scrollForward')}>
              {dir === 'rtl' ? CHEVRON_LEFT : CHEVRON_RIGHT}
            </button>
          </div>
        </div>
        <div className="stories-row" ref={storiesRef}>
          {storyDoctors.map((doctor) => (
            <Link key={doctor._id} to={`/doctors/${doctor._id}`} className="story" title={doctor.name}>
              <span className="story-ring">
                {doctor.photo ? (
                  <img src={doctor.photo} alt={t('doctorPhotoAlt', { name: doctorNameLabel(t, doctor.name) })} loading="lazy" />
                ) : (
                  <span className="story-fallback">{shortName(doctorNameLabel(t, doctor.name)).slice(0, 2)}</span>
                )}
              </span>
              <span className="story-name">{shortName(doctorNameLabel(t, doctor.name))}</span>
              <span className="story-spec muted">{specialtyLabel(t, doctor.specialty)}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="container section">
        <div className="section-head">
          <h2>{t('browseBySpecialty')}</h2>
          <div className="slider-btns">
            <button type="button" className="slider-btn" onClick={() => scrollRow(catsRef, false)} aria-label={t('scrollBack')}>
              {dir === 'rtl' ? CHEVRON_RIGHT : CHEVRON_LEFT}
            </button>
            <button type="button" className="slider-btn" onClick={() => scrollRow(catsRef, true)} aria-label={t('scrollForward')}>
              {dir === 'rtl' ? CHEVRON_LEFT : CHEVRON_RIGHT}
            </button>
          </div>
        </div>
        <div className="cats-slider" ref={catsRef}>
          <Link to="/doctors" className="cat-tile cat-tile-all">
            <span className="cat-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="3" width="7.5" height="7.5" rx="1.5" />
                <rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5" />
                <rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5" />
                <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5" />
              </svg>
            </span>
            <span className="cat-label">{t('heroAllSpecialties')}</span>
          </Link>
          {specialties.map((s) => (
            <Link key={s} to="/doctors" state={{ specialty: s }} className="cat-tile">
              <span className="cat-icon">
                <SpecialtyIcon name={s} />
              </span>
              <span className="cat-label">{specialtyLabel(t, s)}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="container section">
        <div className="section-head">
          <h2>{t('topRated')}</h2>
          <Link to="/doctors" className="link">
            {t('seeAll')}
          </Link>
        </div>
        <div className="card-grid">
          {topDoctors.map((doctor) => (
            <DoctorCard key={doctor._id} doctor={doctor} />
          ))}
        </div>
      </section>

      <section className="container section">
        <div className="section-head">
          <h2>{t('featuredTitle')}</h2>
          <Link to="/doctors" className="link">
            {t('seeAll')}
          </Link>
        </div>
        <div className="featured-grid">
          {featuredDoctors.map((doctor) => (
            <article key={doctor._id} className="featured-card">
              <div className="featured-photo">
                {doctor.photo ? (
                  <img src={doctor.photo} alt={t('doctorPhotoAlt', { name: doctorNameLabel(t, doctor.name) })} loading="lazy" />
                ) : (
                  <span className="avatar">{(doctor.name ?? 'Dr').replace(/^Dr\.?\s*/i, '').slice(0, 2).toUpperCase()}</span>
                )}
              </div>
              <div className="featured-body">
                <h3>{doctorNameLabel(t, doctor.name)}</h3>
                <p className="muted">
                  {specialtyLabel(t, doctor.specialty)} - {cityLabel(t, doctor.city)}
                </p>
                <RatingStars value={doctor.ratingAvg} count={doctor.ratingCount} />
                <p className="muted featured-bio">{doctor.bio}</p>
                {doctor.education?.[0] && (
                  <p className="featured-edu muted">{GRAD_CAP_ICON}{doctor.education[0]}</p>
                )}
                <Link className="btn btn-primary featured-book" to={`/doctors/${doctor._id}`}>
                  {t('featuredBook')}
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="container section">
        <div className="recommender">
          <div className="recommender-copy">
            <h2>{t('recommenderTitle')}</h2>
            <p className="muted">{t('recommenderSubtitle')}</p>
            <form className="recommender-form" onSubmit={recommend}>
              <input
                type="text"
                value={symptom}
                onChange={(e) => setSymptom(e.target.value)}
                placeholder={t('symptomPlaceholder')}
                aria-label={t('recommenderTitle')}
                maxLength={120}
              />
              <button
                type="submit"
                className="btn btn-primary"
                disabled={recommending || symptom.trim().length < 2}
              >
                {recommending ? t('recommenderSearching') : t('recommenderButton')}
              </button>
            </form>
            <p className="muted recommender-hint">{t('recommenderHint')}</p>

            {recommendation && (
              <div className="recommender-result">
                {recommendation.matched.length > 0 ? (
                  <p className="muted">
                    {t('matchedPhrases', { list: recommendation.matched.join(', ') })}
                  </p>
                ) : (
                  <p className="muted">{t('noMatchGeneral')}</p>
                )}
                <div className="chip-row">
                  {recommendation.specialties.map((s) => (
                    <Link key={s} className="chip" to="/doctors" state={{ specialty: s }}>
                      {specialtyLabel(t, s)}
                    </Link>
                  ))}
                </div>
                {recommendation.doctors.length > 0 && (
                  <>
                    <h3>{t('recommendedDoctors')}</h3>
                    <div className="card-grid">
                      {recommendation.doctors.slice(0, 3).map((doctor) => (
                        <DoctorCard key={doctor._id} doctor={doctor} />
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="container section">
        <h2>{t('whyHakim')}</h2>
        <div className="feature-grid">
          {features.map((feature) => (
            <div key={feature.title} className="feature-card">
              <span className="feature-icon">{feature.icon}</span>
              <h3>{feature.title}</h3>
              <p className="muted">{feature.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container section">
        <h2>{t('howItWorks')}</h2>
        <div className="steps">
          <div className="step">
            <span className="step-num">1</span>
            <h3>{t('step1Title')}</h3>
            <p className="muted">{t('step1Desc')}</p>
          </div>
          <div className="step">
            <span className="step-num">2</span>
            <h3>{t('step2Title')}</h3>
            <p className="muted">{t('step2Desc')}</p>
          </div>
          <div className="step">
            <span className="step-num">3</span>
            <h3>{t('step3Title')}</h3>
            <p className="muted">{t('step3Desc')}</p>
          </div>
        </div>
      </section>

      <section className="container section">
        <div className="section-head">
          <h2>{t('clinicsTitle')}</h2>
          <span className="muted clinics-hint">{t('clinicsSubtitle')}</span>
        </div>
        <div className="clinics-grid">
          {CLINIC_SECTIONS.map((n) => (
            <article key={n} className="clinic-card">
              <img className="clinic-photo" src={`/images/clinics/c0${n}.jpg`} alt={t(`clinic${n}Name`)} loading="lazy" />
              <div className="clinic-body">
                <div className="clinic-title-row">
                  <h3>{t(`clinic${n}Name`)}</h3>
                  <span className="clinic-city">{t(`clinic${n}City`)}</span>
                </div>
                <p className="muted clinic-addr">{PIN_ICON}{t(`clinic${n}Address`)}</p>
                <a className="clinic-tel" href={`tel:${t(`clinic${n}Phone`)}`}>
                  {PHONE_ICON}
                  <span dir="ltr">{t(`clinic${n}Phone`)}</span>
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="container section">
        <h2>{t('faqTitle')}</h2>
        <div className="faq-list">
          {faqs.map((faq) => (
            <details key={faq.q} className="faq-item">
              <summary>{faq.q}</summary>
              <p className="muted">{faq.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
