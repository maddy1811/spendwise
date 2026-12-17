const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });

export const formatCurrency = (value) => currency.format(value || 0);

// Dates are stored as UTC midnight, so format them in UTC to avoid
// showing the previous day for users west of Greenwich.
export const formatDate = (value) =>
  new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

export const formatMonth = (yyyyMm) => {
  const [y, m] = yyyyMm.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-IN', { month: 'short', year: 'numeric', timeZone: 'UTC' });
};

/** Today's date in the user's local time zone as YYYY-MM-DD (for <input type="date">). */
export function todayISO() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Converts a stored date into the YYYY-MM-DD string a date input expects. */
export const toInputDate = (value) => new Date(value).toISOString().slice(0, 10);
