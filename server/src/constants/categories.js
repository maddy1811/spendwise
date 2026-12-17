// Single source of truth for allowed categories (used by model, validator and queries).
export const CATEGORIES = Object.freeze([
  'Food',
  'Transport',
  'Housing',
  'Utilities',
  'Entertainment',
  'Health',
  'Shopping',
  'Education',
  'Other',
]);

export const MAX_AMOUNT = 10_000_000;
export const MAX_NOTE_LENGTH = 300;
export const TITLE_MIN = 2;
export const TITLE_MAX = 100;
