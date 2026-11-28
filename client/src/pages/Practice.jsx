import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { useI18n } from '../i18n/index.jsx';
import { minutesToLabel } from '../utils/format.js';

const DAY_ORDER = [0, 1, 2, 3, 4, 5, 6];

// 04:00 - 23:00 in 30-minute steps covers every sensible clinic window.
const TIME_OPTIONS = [];
for (let m = 240; m <= 1380; m += 30) TIME_OPTIONS.push(m);

const SLOT_OPTIONS = [10, 15, 20, 30, 45, 60];

// Self-service editor for the doctor's public profile and weekly schedule,
// backed by GET/PUT /api/doctors/me. Saving immediately busts the directory
// caches server-side, so public pages reflect the change at once.
export function Practice() {
  const { t } = useI18n();
  const [status, setStatus] = useState('loading'); // loading | ready | missing
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState('');
  const [error, setError] = useState('');
  const [form, setForm] = useState(null);

  const load = useCallback(async () => {
    setStatus('loading');
    setError('');
    try {
      const { doctor } = await api('/doctors/me');
      setForm({
        bio: doctor.bio ?? '',
        city: doctor.city ?? '',
        fee: doctor.fee ?? 0,
        experienceYears: doctor.experienceYears ?? 0,
        clinicAddress: doctor.clinicAddress ?? '',
        educationText: (doctor.education ?? []).join('\n'),
        workDays: doctor.schedule?.workDays ?? [],
        startMinute: doctor.schedule?.startMinute ?? 540,
        endMinute: doctor.schedule?.endMinute ?? 1020,
        slotMinutes: doctor.schedule?.slotMinutes ?? 30
      });
      setStatus('ready');
    } catch (err) {
      setStatus(err.code === 'NO_DOCTOR_PROFILE' ? 'missing' : 'ready');
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const set = (field) => (event) => {
    const value = event.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const toggleDay = (day) => {
    setForm((prev) => ({
      ...prev,
      workDays: prev.workDays.includes(day)
        ? prev.workDays.filter((d) => d !== day)
        : [...prev.workDays, day].sort((a, b) => a - b)
    }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setFlash('');
    setError('');
    try {
      const body = {
        bio: form.bio,
        city: form.city,
        fee: Number(form.fee),
        experienceYears: Number(form.experienceYears),
        clinicAddress: form.clinicAddress,
        education: form.educationText
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean),
        schedule: {
          workDays: form.workDays,
          startMinute: Number(form.startMinute),
          endMinute: Number(form.endMinute),
          slotMinutes: Number(form.slotMinutes)
        }
      };
      await api('/doctors/me', { method: 'PUT', body });
      setFlash(t('practiceSaved'));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (status === 'loading') {
    return (
      <div className="container section">
        <p className="muted">{t('loadingPractice')}</p>
      </div>
    );
  }

  if (status === 'missing') {
    return (
      <div className="container section">
        <h1>{t('practiceTitle')}</h1>
        {error && <p className="form-error">{error}</p>}
        <p className="muted">{t('practiceNotFound')}</p>
      </div>
    );
  }

  const endOptions = TIME_OPTIONS.filter((m) => m > Number(form.startMinute));

  return (
    <div className="container section">
      <div className="section-head">
        <h1>{t('practiceTitle')}</h1>
      </div>
      <p className="muted">{t('practiceSubtitle')}</p>

      {flash && <p className="flash">{flash}</p>}
      {error && <p className="form-error">{error}</p>}

      <form onSubmit={submit} className="practice-editor">
        <section className="practice-panel">
          <h2>{t('sectionProfile')}</h2>

          <label className="field">
            {t('bio')}
            <textarea
              rows={4}
              maxLength={1200}
              value={form.bio}
              onChange={set('bio')}
              placeholder={t('bioPlaceholder')}
            />
          </label>

          <div className="field-row">
            <label className="field">
              {t('consultationFee')}
              <input
                type="number"
                min={0}
                max={100000}
                required
                value={form.fee}
                onChange={set('fee')}
              />
            </label>
            <label className="field">
              {t('yearsExperience')}
              <input
                type="number"
                min={0}
                max={70}
                required
                value={form.experienceYears}
                onChange={set('experienceYears')}
              />
            </label>
          </div>

          <div className="field-row">
            <label className="field">
              {t('city')}
              <input
                type="text"
                maxLength={100}
                required
                value={form.city}
                onChange={set('city')}
              />
            </label>
            <label className="field">
              {t('clinicAddress')}
              <input
                type="text"
                maxLength={240}
                value={form.clinicAddress}
                onChange={set('clinicAddress')}
                placeholder={t('clinicAddressPlaceholder')}
              />
            </label>
          </div>

          <label className="field">
            {t('educationList')}
            <textarea
              rows={3}
              value={form.educationText}
              onChange={set('educationText')}
              placeholder={'MD, Tehran University\nFellowship, Cardiology'}
            />
          </label>
        </section>

        <section className="practice-panel">
          <h2>{t('sectionSchedule')}</h2>

          <div className="field">
            <span className="field-label">{t('workDays')}</span>
            <div className="day-checks">
              {DAY_ORDER.map((day) => (
                <label
                  key={day}
                  className={form.workDays.includes(day) ? 'day-check active' : 'day-check'}
                >
                  <input
                    type="checkbox"
                    checked={form.workDays.includes(day)}
                    onChange={() => toggleDay(day)}
                  />
                  {t(`day${day}`)}
                </label>
              ))}
            </div>
            {form.workDays.length === 0 && (
              <p className="form-error">{t('pickWorkDays')}</p>
            )}
          </div>

          <div className="field-row">
            <label className="field">
              {t('workStart')}
              <select value={form.startMinute} onChange={set('startMinute')}>
                {TIME_OPTIONS.map((m) => (
                  <option key={m} value={m}>
                    {minutesToLabel(m)}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              {t('workEnd')}
              <select value={form.endMinute} onChange={set('endMinute')}>
                {endOptions.map((m) => (
                  <option key={m} value={m}>
                    {minutesToLabel(m)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="field">
            {t('slotLength')}
            <select value={form.slotMinutes} onChange={set('slotMinutes')}>
              {SLOT_OPTIONS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={busy || form.workDays.length === 0}
          >
            {busy ? t('savingPractice') : t('savePractice')}
          </button>
        </section>
      </form>
    </div>
  );
}
