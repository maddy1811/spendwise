import { SORT_OPTIONS } from '../constants.js';

export default function ExpenseFilters({ filters, categories, onChange, onReset }) {
  const update = (event) => onChange({ ...filters, [event.target.name]: event.target.value });
  const isFiltered = filters.search || filters.category || filters.from || filters.to;
  const rangeInvalid = filters.from && filters.to && filters.from > filters.to;

  return (
    <div className="filters" role="search">
      <input
        className="filters-search"
        type="search"
        name="search"
        value={filters.search}
        onChange={update}
        placeholder="Search title or note…"
        aria-label="Search expenses"
      />
      <select name="category" value={filters.category} onChange={update} aria-label="Filter by category">
        <option value="">All categories</option>
        {categories.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>
      <label className="filters-date">
        <span>From</span>
        <input type="date" name="from" value={filters.from} onChange={update} max={filters.to || undefined} />
      </label>
      <label className="filters-date">
        <span>To</span>
        <input type="date" name="to" value={filters.to} onChange={update} min={filters.from || undefined} />
      </label>
      <select name="sort" value={filters.sort} onChange={update} aria-label="Sort expenses">
        {SORT_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {isFiltered && (
        <button type="button" className="btn btn-ghost btn-sm" onClick={onReset}>
          Clear filters
        </button>
      )}
      {rangeInvalid && <p className="field-error filters-error">"From" must be before "To".</p>}
    </div>
  );
}
