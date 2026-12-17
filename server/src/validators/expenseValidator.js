import {
  CATEGORIES,
  MAX_AMOUNT,
  MAX_NOTE_LENGTH,
  TITLE_MAX,
  TITLE_MIN,
} from '../constants/categories.js';

const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const SORT_OPTIONS = Object.freeze({
  date_desc: { date: -1, _id: -1 },
  date_asc: { date: 1, _id: 1 },
  amount_desc: { amount: -1, _id: -1 },
  amount_asc: { amount: 1, _id: 1 },
});
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;

/** Parses "YYYY-MM-DD" or any ISO string. Returns null when invalid. */
function parseDate(value) {
  if (typeof value !== 'string' || value.trim() === '') return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Accepts numbers and numeric strings ("12.50"); rejects everything else. */
function parseAmount(value) {
  if (typeof value === 'number') return value;
  if (typeof value === 'string' && value.trim() !== '') return Number(value);
  return NaN;
}

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Validates and normalises an expense payload.
 * Returns { data, errors } - `errors` maps field name -> message.
 * Only whitelisted fields are copied into `data`, so unknown fields
 * (e.g. `_id`, `createdAt`) can never be written by a client.
 */
export function validateExpense(body) {
  const input = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
  const errors = {};
  const data = {};

  // title
  if (typeof input.title !== 'string' || input.title.trim() === '') {
    errors.title = 'Title is required';
  } else {
    const title = input.title.trim();
    if (title.length < TITLE_MIN) errors.title = `Title must be at least ${TITLE_MIN} characters`;
    else if (title.length > TITLE_MAX) errors.title = `Title must be at most ${TITLE_MAX} characters`;
    else data.title = title;
  }

  // amount
  const amount = parseAmount(input.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    errors.amount = 'Amount must be a number greater than 0';
  } else if (amount > MAX_AMOUNT) {
    errors.amount = `Amount cannot exceed ${MAX_AMOUNT}`;
  } else {
    data.amount = Math.round(amount * 100) / 100; // store at most 2 decimals
  }

  // category
  if (!CATEGORIES.includes(input.category)) {
    errors.category = `Category must be one of: ${CATEGORIES.join(', ')}`;
  } else {
    data.category = input.category;
  }

  // date - allow up to one day ahead to tolerate client/server time-zone differences
  const date = parseDate(input.date);
  if (!date) {
    errors.date = 'A valid date is required (YYYY-MM-DD)';
  } else if (date.getTime() > Date.now() + ONE_DAY_MS) {
    errors.date = 'Date cannot be in the future';
  } else {
    data.date = date;
  }

  // note (optional)
  if (input.note !== undefined && input.note !== null) {
    if (typeof input.note !== 'string') errors.note = 'Note must be text';
    else if (input.note.trim().length > MAX_NOTE_LENGTH) errors.note = `Note must be at most ${MAX_NOTE_LENGTH} characters`;
    else data.note = input.note.trim();
  } else {
    data.note = '';
  }

  return { data, errors };
}

/**
 * Turns the list endpoint's query string into a MongoDB filter, sort and
 * pagination settings. Invalid values produce errors instead of being ignored,
 * so the client learns about typos like ?sort=price.
 */
export function parseListQuery(query = {}) {
  const errors = {};
  const filter = buildDateFilter(query, errors);

  if (query.category !== undefined && query.category !== '') {
    if (!CATEGORIES.includes(query.category)) errors.category = 'Unknown category';
    else filter.category = query.category;
  }

  if (typeof query.search === 'string' && query.search.trim() !== '') {
    const pattern = new RegExp(escapeRegex(query.search.trim().slice(0, 100)), 'i');
    filter.$or = [{ title: pattern }, { note: pattern }];
  }

  const sortKey = query.sort || 'date_desc';
  const sort = SORT_OPTIONS[sortKey];
  if (!sort) errors.sort = `Sort must be one of: ${Object.keys(SORT_OPTIONS).join(', ')}`;

  const page = query.page === undefined ? 1 : Number(query.page);
  if (!Number.isInteger(page) || page < 1) errors.page = 'Page must be a positive integer';

  const limit = query.limit === undefined ? DEFAULT_LIMIT : Number(query.limit);
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
    errors.limit = `Limit must be an integer between 1 and ${MAX_LIMIT}`;
  }

  return { filter, sort, page, limit, errors };
}

/** Builds the `date` part of a filter from ?from= and ?to= (both inclusive). */
export function buildDateFilter(query = {}, errors = {}) {
  const filter = {};
  const range = {};

  if (query.from) {
    const from = parseDate(query.from);
    if (!from) errors.from = 'Invalid "from" date';
    else range.$gte = from;
  }
  if (query.to) {
    const to = parseDate(query.to);
    if (!to) errors.to = 'Invalid "to" date';
    else {
      // A plain "YYYY-MM-DD" means "until the end of that day".
      if (/^\d{4}-\d{2}-\d{2}$/.test(query.to)) to.setUTCHours(23, 59, 59, 999);
      range.$lte = to;
    }
  }
  if (range.$gte && range.$lte && range.$gte > range.$lte) {
    errors.to = '"to" date must be on or after "from" date';
  }
  if (Object.keys(range).length) filter.date = range;
  return filter;
}
