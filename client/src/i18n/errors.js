// Map stable server error codes to translation keys. Unknown codes fall
// back to the raw (English) server message, so nothing ever renders as a
// bare key. Codes come from server ApiError payloads via api/client.js.
const ERROR_KEYS = {
  VALIDATION_FAILED: 'errorValidationFailed',
  EMAIL_TAKEN: 'errorEmailTaken',
  INVALID_CREDENTIALS: 'errorInvalidCredentials',
  ACCOUNT_GONE: 'errorAccountGone',
  WRONG_PASSWORD: 'errorWrongPassword',
  PASSWORD_UNCHANGED: 'errorPasswordUnchanged',
  DATE_IN_PAST: 'errorDateInPast',
  DOCTOR_NOT_FOUND: 'errorDoctorNotFound',
  OUTSIDE_WORKING_HOURS: 'errorOutsideWorkingHours',
  SLOT_TAKEN: 'errorSlotTaken',
  SLOT_ALREADY_BOOKED: 'errorSlotAlreadyBooked',
  APPOINTMENT_NOT_FOUND: 'errorAppointmentNotFound',
  CANCEL_FORBIDDEN: 'errorCancelForbidden',
  CANCEL_NOT_ALLOWED: 'errorCancelNotAllowed',
  RESCHEDULE_FORBIDDEN: 'errorRescheduleForbidden',
  RESCHEDULE_NOT_ALLOWED: 'errorRescheduleNotAllowed',
  NOT_YOUR_QUEUE: 'errorNotYourQueue',
  FORBIDDEN: 'errorForbidden',
  NO_DOCTOR_PROFILE: 'errorNoDoctorProfile',
  SAME_SLOT: 'errorSameSlot',
  BAD_DATE_FORMAT: 'errorBadDateFormat',
  REVIEW_NOT_ALLOWED: 'errorReviewNotAllowed',
  NOTIFICATION_NOT_FOUND: 'errorNotificationNotFound',
  DUPLICATE_RESOURCE: 'errorDuplicateResource',
  MALFORMED_ID: 'errorMalformedId',
  BAD_JSON: 'errorBadJson',
  DB_UNREACHABLE: 'errorDbUnreachable'
};

// Resolve a thrown API error into text in the active locale.
export function errorText(error, t) {
  const key = error?.code ? ERROR_KEYS[error.code] : null;
  return key ? t(key) : (error?.message ?? '');
}
