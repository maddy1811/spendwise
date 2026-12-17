// Keep in sync with server/src/constants/categories.js
export const CATEGORIES = [
  'Food',
  'Transport',
  'Housing',
  'Utilities',
  'Entertainment',
  'Health',
  'Shopping',
  'Education',
  'Other',
];

export const CATEGORY_COLORS = {
  Food: '#f59e0b',
  Transport: '#3b82f6',
  Housing: '#8b5cf6',
  Utilities: '#06b6d4',
  Entertainment: '#ec4899',
  Health: '#10b981',
  Shopping: '#f97316',
  Education: '#6366f1',
  Other: '#64748b',
};

export const SORT_OPTIONS = [
  { value: 'date_desc', label: 'Newest first' },
  { value: 'date_asc', label: 'Oldest first' },
  { value: 'amount_desc', label: 'Highest amount' },
  { value: 'amount_asc', label: 'Lowest amount' },
];

export const PAGE_SIZE = 8;
export const MAX_AMOUNT = 10_000_000;
export const MAX_NOTE_LENGTH = 300;
