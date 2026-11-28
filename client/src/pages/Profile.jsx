import { useState } from 'react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../i18n/index.jsx';
import { errorText } from '../i18n/errors.js';

// Self-service account page, available to every role: edit display details
// (name, phone) and rotate the password with a current-password check.
// Server-side the two actions live at PATCH /api/auth/me and
// POST /api/auth/change-password; both validate with strict Zod schemas.
export function Profile() {
  const { user, updateUser } = useAuth();
  const { t } = useI18n();

  const [form, setForm] = useState({ name: user.name ?? '', phone: user.phone ?? '' });
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileError, setProfileError] = useState('');

  const [pass, setPass] = useState({ current: '', next: '', confirm: '' });
  const [passBusy, setPassBusy] = useState(false);
  const [passMsg, setPassMsg] = useState('');
  const [passError, setPassError] = useState('');

  const saveProfile = async (event) => {
    event.preventDefault();
    setProfileMsg('');
    setProfileError('');
    setProfileBusy(true);
    try {
      const { user: updated } = await api('/auth/me', {
        method: 'PATCH',
        body: { name: form.name.trim(), phone: form.phone.trim() }
      });
      updateUser(updated);
      setProfileMsg(t('profileSaved'));
    } catch (err) {
      setProfileError(errorText(err, t));
    } finally {
      setProfileBusy(false);
    }
  };

  const changePassword = async (event) => {
    event.preventDefault();
    setPassMsg('');
    setPassError('');
    if (pass.next !== pass.confirm) {
      setPassError(t('profilePasswordMismatch'));
      return;
    }
    setPassBusy(true);
    try {
      await api('/auth/change-password', {
        method: 'POST',
        body: { currentPassword: pass.current, newPassword: pass.next }
      });
      setPass({ current: '', next: '', confirm: '' });
      setPassMsg(t('profilePasswordChanged'));
    } catch (err) {
      setPassError(errorText(err, t));
    } finally {
      setPassBusy(false);
    }
  };

  return (
    <div className="container section profile-page">
      <h1>{t('profileTitle')}</h1>
      <p className="muted">{t('profileSubtitle')}</p>

      <div className="profile-grid">
        <form className="profile-card" onSubmit={saveProfile}>
          <h2>{t('profileDetailsTitle')}</h2>

          {profileMsg && <p className="flash">{profileMsg}</p>}
          {profileError && <p className="form-error">{profileError}</p>}

          <label>
            {t('fullName')}
            <input
              required
              minLength={2}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </label>
          <label>
            {t('profilePhone')}
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+1 555 010 2030"
            />
          </label>
          <label>
            {t('email')}
            <input type="email" value={user.email} disabled />
            <span className="muted profile-hint">{t('profileEmailLocked')}</span>
          </label>
          <label>
            {t('profileRole')}
            <input value={user.role} disabled />
          </label>

          <button type="submit" className="btn btn-primary" disabled={profileBusy}>
            {profileBusy ? t('profileSaving') : t('profileSave')}
          </button>
        </form>

        <form className="profile-card" onSubmit={changePassword}>
          <h2>{t('profilePasswordTitle')}</h2>

          {passMsg && <p className="flash">{passMsg}</p>}
          {passError && <p className="form-error">{passError}</p>}

          <label>
            {t('profileCurrentPassword')}
            <input
              type="password"
              required
              value={pass.current}
              onChange={(e) => setPass({ ...pass, current: e.target.value })}
            />
          </label>
          <label>
            {t('profileNewPassword')}
            <input
              type="password"
              required
              minLength={8}
              value={pass.next}
              onChange={(e) => setPass({ ...pass, next: e.target.value })}
              placeholder={t('profileNewPasswordHint')}
            />
          </label>
          <label>
            {t('profileConfirmPassword')}
            <input
              type="password"
              required
              value={pass.confirm}
              onChange={(e) => setPass({ ...pass, confirm: e.target.value })}
            />
          </label>

          <button type="submit" className="btn btn-primary" disabled={passBusy}>
            {passBusy ? t('profileChanging') : t('profileChangePassword')}
          </button>
        </form>
      </div>
    </div>
  );
}
