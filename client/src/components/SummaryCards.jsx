import { formatCurrency } from '../utils/format.js';

export default function SummaryCards({ summary, rangeLabel }) {
  const top = summary?.byCategory[0];
  const cards = [
    { label: 'Total spent', value: formatCurrency(summary?.total), sub: rangeLabel },
    { label: 'Expenses', value: summary?.count ?? 0, sub: 'transactions recorded' },
    { label: 'Average expense', value: formatCurrency(summary?.average), sub: 'per transaction' },
    { label: 'Top category', value: top ? top.category : '—', sub: top ? formatCurrency(top.total) : 'no data yet' },
  ];

  return (
    <section className="summary" aria-label="Spending summary">
      {cards.map((card) => (
        <div key={card.label} className="card stat">
          <p className="stat-label">{card.label}</p>
          <p className="stat-value">{card.value}</p>
          <p className="stat-sub">{card.sub}</p>
        </div>
      ))}
    </section>
  );
}
