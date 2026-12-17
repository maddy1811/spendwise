import { CATEGORY_COLORS } from '../constants.js';
import { formatCurrency, formatMonth } from '../utils/format.js';

/** Category share bars + last-6-months bars, drawn with plain CSS. */
export default function SpendingBreakdown({ summary }) {
  if (!summary || summary.count === 0) {
    return (
      <section className="card">
        <h2>Where your money goes</h2>
        <p className="empty">Add expenses to see a breakdown.</p>
      </section>
    );
  }

  const months = summary.byMonth.slice(-6);
  const maxMonth = Math.max(...months.map((m) => m.total));

  return (
    <section className="card">
      <h2>Where your money goes</h2>
      <ul className="breakdown">
        {summary.byCategory.map((c) => {
          const share = (c.total / summary.total) * 100;
          return (
            <li key={c.category}>
              <div className="breakdown-row">
                <span>{c.category}</span>
                <span className="muted">
                  {formatCurrency(c.total)} · {share.toFixed(0)}%
                </span>
              </div>
              <div className="bar" role="img" aria-label={`${c.category}: ${share.toFixed(0)} percent`}>
                <span style={{ width: `${share}%`, background: CATEGORY_COLORS[c.category] }} />
              </div>
            </li>
          );
        })}
      </ul>

      <h3>Monthly trend</h3>
      <div className="months">
        {months.map((m) => (
          <div key={m.month} className="month" title={`${formatMonth(m.month)}: ${formatCurrency(m.total)}`}>
            <div className="month-bar">
              <span style={{ height: `${Math.max(4, (m.total / maxMonth) * 100)}%` }} />
            </div>
            <span className="month-label">{formatMonth(m.month).split(' ')[0]}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
