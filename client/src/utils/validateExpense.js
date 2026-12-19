import { CATEGORIES, MAX_AMOUNT, MAX_NOTE_LENGTH } from '../constants.js';
import { todayISO } from './format.js';

/**
 * Client-side validation for instant feedback. The server validates again,
 * so this is a convenience, not a security boundary.
 * Returns an object mapping field -> error message (empty when valid).
 */
export function validateExpense(values, categories = CATEGORIES) {
  const errors = {};
  const title = values.title.trim();
  const amount = Number(values.amount);

  if (!title) errors.title = 'Title is required';
  else if (title.length < 2) errors.title = 'Title must be at least 2 characters';
  else if (title.length > 100) errors.title = 'Title must be at most 100 characters';

  if (values.amount === '' || values.amount === null) errors.amount = 'Amount is required';
  else if (!Number.isFinite(amount) || amount <= 0) errors.amount = 'Amount must be greater than 0';
  else if (amount > MAX_AMOUNT) errors.amount = 'Amount is too large';

  if (!categories.includes(values.category)) errors.category = 'Choose a category';

  if (!values.date) errors.date = 'Date is required';
  else if (values.date > todayISO()) errors.date = 'Date cannot be in the future';

  if (values.note.length > MAX_NOTE_LENGTH) errors.note = `Note must be at most ${MAX_NOTE_LENGTH} characters`;

  return errors;
}
