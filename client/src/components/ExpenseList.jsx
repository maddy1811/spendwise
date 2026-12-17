import { CATEGORY_COLORS } from '../constants.js';
import { formatCurrency, formatDate } from '../utils/format.js';

export default function ExpenseList({ expenses, loading, editingId, onEdit, onDelete, hasFilters }) {
  if (loading && expenses.length === 0) {
    return <p className="empty">Loading expenses…</p>;
  }

  if (expenses.length === 0) {
    return (
      <p className="empty">
        {hasFilters ? 'No expenses match these filters.' : 'No expenses yet. Add your first one to get started.'}
      </p>
    );
  }

  return (
    <ul className={`expense-list${loading ? ' is-loading' : ''}`} aria-busy={loading}>
      {expenses.map((expense) => (
        <li key={expense._id} className={`expense${editingId === expense._id ? ' is-editing' : ''}`}>
          <span
            className="expense-dot"
            style={{ background: CATEGORY_COLORS[expense.category] }}
            aria-hidden="true"
          />
          <div className="expense-main">
            <p className="expense-title">{expense.title}</p>
            <p className="expense-meta">
              <span className="tag">{expense.category}</span>
              <span>{formatDate(expense.date)}</span>
            </p>
            {expense.note && <p className="expense-note">{expense.note}</p>}
          </div>
          <p className="expense-amount">{formatCurrency(expense.amount)}</p>
          <div className="expense-actions">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => onEdit(expense)}>
              Edit
            </button>
            <button type="button" className="btn btn-danger btn-sm" onClick={() => onDelete(expense)}>
              Delete
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
