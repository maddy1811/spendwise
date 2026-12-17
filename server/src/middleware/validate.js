import mongoose from 'mongoose';
import { ApiError } from '../utils/ApiError.js';
import { validateExpense } from '../validators/expenseValidator.js';

/** Validates the request body and exposes the clean data as req.validated. */
export function validateExpenseBody(req, res, next) {
  const { data, errors } = validateExpense(req.body);
  if (Object.keys(errors).length > 0) {
    throw new ApiError(400, 'Validation failed', errors);
  }
  req.validated = data;
  next();
}

/** Rejects malformed ids before they hit the database (avoids CastErrors). */
export function validateObjectId(req, res, next, id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, `Invalid expense id: ${id}`);
  }
  next();
}
