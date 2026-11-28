import { test } from 'node:test';
import assert from 'node:assert/strict';
import { updateProfileSchema, changePasswordSchema } from '../src/validators/profile.js';

test('updateProfileSchema accepts a clean profile update', () => {
  const parsed = updateProfileSchema.parse({
    name: '  Jane Smith  ',
    phone: ' +1 555 010 2030 '
  });
  assert.equal(parsed.name, 'Jane Smith');
  assert.equal(parsed.phone, '+1 555 010 2030');
});

test('updateProfileSchema trims and allows an empty phone', () => {
  const parsed = updateProfileSchema.parse({ name: 'Ali Rezaei', phone: '' });
  assert.equal(parsed.phone, '');
});

test('updateProfileSchema rejects names that are too short', () => {
  assert.throws(() => updateProfileSchema.parse({ name: 'A', phone: '' }));
});

test('updateProfileSchema rejects letters inside the phone number', () => {
  assert.throws(() => updateProfileSchema.parse({ name: 'Jane Smith', phone: 'call me' }));
});

test('updateProfileSchema rejects unknown extra fields', () => {
  assert.throws(() =>
    updateProfileSchema.parse({ name: 'Jane Smith', phone: '', role: 'admin' })
  );
});

test('changePasswordSchema accepts a strong new password', () => {
  const parsed = changePasswordSchema.parse({
    currentPassword: 'Hakim#12345',
    newPassword: 'N3wSecretPass'
  });
  assert.equal(parsed.newPassword, 'N3wSecretPass');
});

test('changePasswordSchema rejects short passwords', () => {
  assert.throws(() =>
    changePasswordSchema.parse({ currentPassword: 'x', newPassword: 'short1' })
  );
});

test('changePasswordSchema rejects passwords without a digit', () => {
  assert.throws(() =>
    changePasswordSchema.parse({ currentPassword: 'x', newPassword: 'onlyletters' })
  );
});

test('changePasswordSchema rejects passwords without a letter', () => {
  assert.throws(() =>
    changePasswordSchema.parse({ currentPassword: 'x', newPassword: '12345678' })
  );
});
