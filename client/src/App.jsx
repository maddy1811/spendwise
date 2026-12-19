import { useCallback, useEffect, useState } from 'react';
import * as api from './api/expenses.js';
import ExpenseFilters from './components/ExpenseFilters.jsx';
import ExpenseForm from './components/ExpenseForm.jsx';
import ExpenseList from './components/ExpenseList.jsx';
import Pagination from './components/Pagination.jsx';
import SpendingBreakdown from './components/SpendingBreakdown.jsx';
import SummaryCards from './components/SummaryCards.jsx';
import Toast from './components/Toast.jsx';
import { PAGE_SIZE } from './constants.js';
import { useCategories } from './hooks/useCategories.js';
import { useDebounce } from './hooks/useDebounce.js';
import { formatDate } from './utils/format.js';

const INITIAL_FILTERS = { search: '', category: '', from: '', to: '', sort: 'date_desc' };

export default function App() {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [page, setPage] = useState(1);
  const [expenses, setExpenses] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [editing, setEditing] = useState(null);
  const [toast, setToast] = useState(null);
  const [reloadKey, setReloadKey] = useState(0); // bump to refetch after a change

  const categories = useCategories();
  const search = useDebounce(filters.search, 350);
  const { category, from, to, sort } = filters;
  const rangeInvalid = Boolean(from && to && from > to);

  // Fetch the current page and the summary whenever filters/page change.
  // AbortController cancels stale requests so fast typing can't show old results.
  useEffect(() => {
    if (rangeInvalid) return undefined;
    const controller = new AbortController();
    setLoading(true);
    setLoadError('');

    Promise.all([
      api.fetchExpenses({ search, category, from, to, sort, page, limit: PAGE_SIZE }, controller.signal),
      api.fetchSummary({ from, to }, controller.signal),
    ])
      .then(([list, summaryData]) => {
        // If a delete emptied the last page, step back one page.
        if (list.data.length === 0 && page > 1) {
          setPage(list.pagination.totalPages);
          return;
        }
        setExpenses(list.data);
        setPagination(list.pagination);
        setSummary(summaryData);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setLoadError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [search, category, from, to, sort, page, reloadKey, rangeInvalid]);

  const reload = () => setReloadKey((k) => k + 1);
  const closeToast = useCallback(() => setToast(null), []);

  function handleFiltersChange(next) {
    setFilters(next);
    setPage(1);
  }

  async function handleSubmit(values) {
    // Errors propagate to ExpenseForm, which shows them next to the fields.
    if (editing) {
      await api.updateExpense(editing._id, values);
      setEditing(null);
      setToast({ type: 'success', message: 'Expense updated' });
    } else {
      await api.createExpense(values);
      setToast({ type: 'success', message: 'Expense added' });
    }
    reload();
  }

  async function handleDelete(expense) {
    if (!window.confirm(`Delete "${expense.title}"? This cannot be undone.`)) return;
    try {
      await api.deleteExpense(expense._id);
      if (editing?._id === expense._id) setEditing(null);
      setToast({ type: 'success', message: 'Expense deleted' });
      reload();
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    }
  }

  function handleEdit(expense) {
    setEditing(expense);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const rangeLabel =
    from || to ? `${from ? formatDate(from) : 'start'} – ${to ? formatDate(to) : 'today'}` : 'all time';
  const hasFilters = Boolean(filters.search || category || from || to);

  return (
    <div className="app">
      <header className="header">
        <div>
          <h1>SpendWise</h1>
          <p className="muted">Track every rupee and see where your money goes.</p>
        </div>
      </header>

      {loadError && (
        <div className="alert alert-error" role="alert">
          <span>{loadError}</span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={reload}>
            Retry
          </button>
        </div>
      )}

      <SummaryCards summary={summary} rangeLabel={rangeLabel} />

      <main className="layout">
        <aside className="sidebar">
          <ExpenseForm
            editing={editing}
            categories={categories}
            onSubmit={handleSubmit}
            onCancel={() => setEditing(null)}
          />
          <SpendingBreakdown summary={summary} />
        </aside>

        <section className="card list-panel">
          <h2>Expenses</h2>
          <ExpenseFilters
            filters={filters}
            categories={categories}
            onChange={handleFiltersChange}
            onReset={() => handleFiltersChange(INITIAL_FILTERS)}
          />
          <ExpenseList
            expenses={expenses}
            loading={loading}
            editingId={editing?._id}
            onEdit={handleEdit}
            onDelete={handleDelete}
            hasFilters={hasFilters}
          />
          <Pagination pagination={pagination} onPageChange={setPage} />
        </section>
      </main>

      <Toast toast={toast} onClose={closeToast} />
    </div>
  );
}
