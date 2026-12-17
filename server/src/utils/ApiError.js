/**
 * An error that carries an HTTP status code and optional field-level details.
 * Thrown anywhere in the request pipeline and turned into a JSON response
 * by the central error handler.
 */
export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}
