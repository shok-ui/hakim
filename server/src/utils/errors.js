// Small error handling helpers shared by every route.

// ApiError carries an optional stable machine `code` alongside the human
// message. Clients use the code to localize error messages while the
// message itself stays the single source of truth in English.
export class ApiError extends Error {
  constructor(status, message, details, code) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    if (details !== undefined) this.details = details;
    if (code !== undefined) this.code = code;
  }
}

// Express 4 does not forward rejected promises from async handlers, so every
// async route is wrapped with this helper.
export const asyncHandler = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);
