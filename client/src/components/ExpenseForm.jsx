import { useEffect, useState } from 'react';
import { MAX_NOTE_LENGTH } from '../constants.js';
import { toInputDate, todayISO } from '../utils/format.js';
import { validateExpense } from '../utils/validateExpense.js';

const emptyValues = () => ({ title: '', amount: '', category: 'Food', date: todayISO(), note: '' });

const toFormValues = (expense) => ({
  title: expense.title,
  amount: String(expense.amount),
  category: expense.category,
  date: toInputDate(expense.date),
  note: expense.note || '',
});

/**
 * Used for both "add" and "edit". `onSubmit` must return a promise; if it
 * rejects with field details from the API, they are shown next to the inputs.
 */
export default function ExpenseForm({ editing, categories, onSubmit, onCancel }) {
  const [values, setValues] = useState(emptyValues);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Load the selected expense into the form (or clear it when editing ends).
  useEffect(() => {
    setValues(editing ? toFormValues(editing) : emptyValues());
    setErrors({});
    setFormError('');
  }, [editing]);

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');
    const clientErrors = validateExpense(values, categories);
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({ ...values, title: values.title.trim(), amount: Number(values.amount), note: values.note.trim() });
      if (!editing) setValues(emptyValues());
    } catch (err) {
      if (err.details) setErrors(err.details);
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  const fieldProps = (name) => ({
    id: `expense-${name}`,
    name,
    value: values[name],
    onChange: handleChange,
    'aria-invalid': Boolean(errors[name]),
    'aria-describedby': errors[name] ? `expense-${name}-error` : undefined,
  });

  const fieldError = (name) =>
    errors[name] ? (
      <p className="field-error" id={`expense-${name}-error`}>
        {errors[name]}
      </p>
    ) : null;

  return (
    <form className="card form" onSubmit={handleSubmit} noValidate>
      <h2>{editing ? 'Edit expense' : 'Add expense'}</h2>

      <div className="field">
        <label htmlFor="expense-title">Title</label>
        <input {...fieldProps('title')} placeholder="e.g. Groceries" maxLength={100} autoComplete="off" />
        {fieldError('title')}
      </div>

      <div className="field-row">
        <div className="field">
          <label htmlFor="expense-amount">Amount (₹)</label>
          <input {...fieldProps('amount')} type="number" inputMode="decimal" min="0.01" step="0.01" placeholder="0.00" />
          {fieldError('amount')}
        </div>
        <div className="field">
          <label htmlFor="expense-date">Date</label>
          <input {...fieldProps('date')} type="date" max={todayISO()} />
          {fieldError('date')}
        </div>
      </div>

      <div className="field">
        <label htmlFor="expense-category">Category</label>
        <select {...fieldProps('category')}>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        {fieldError('category')}
      </div>

      <div className="field">
        <label htmlFor="expense-note">
          Note <span className="muted">(optional)</span>
        </label>
        <textarea {...fieldProps('note')} rows={2} maxLength={MAX_NOTE_LENGTH} placeholder="Any details worth remembering" />
        <p className="hint">
          {values.note.length}/{MAX_NOTE_LENGTH}
        </p>
        {fieldError('note')}
      </div>

      {formError && (
        <p className="alert alert-error" role="alert">
          {formError}
        </p>
      )}

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving…' : editing ? 'Save changes' : 'Add expense'}
        </button>
        {editing && (
          <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={submitting}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
