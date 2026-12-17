import { Expense } from '../models/Expense.js';
import { ApiError } from '../utils/ApiError.js';
import { buildDateFilter, parseListQuery } from '../validators/expenseValidator.js';

const round2 = (n) => Math.round(n * 100) / 100;

function assertNoErrors(errors) {
  if (Object.keys(errors).length > 0) {
    throw new ApiError(400, 'Invalid query parameters', errors);
  }
}

// GET /api/expenses?category=&from=&to=&search=&sort=&page=&limit=
export async function listExpenses(req, res) {
  const { filter, sort, page, limit, errors } = parseListQuery(req.query);
  assertNoErrors(errors);

  const [items, total] = await Promise.all([
    Expense.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).lean(),
    Expense.countDocuments(filter),
  ]);

  res.json({
    data: items,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  });
}

// GET /api/expenses/summary?from=&to=
export async function getSummary(req, res) {
  const errors = {};
  const match = buildDateFilter(req.query, errors);
  assertNoErrors(errors);

  // One round-trip: $facet runs three independent aggregations on the same matched set.
  const [result] = await Expense.aggregate([
    { $match: match },
    {
      $facet: {
        totals: [
          { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 }, average: { $avg: '$amount' } } },
        ],
        byCategory: [
          { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
          { $sort: { total: -1 } },
        ],
        byMonth: [
          {
            $group: {
              _id: { $dateToString: { format: '%Y-%m', date: '$date' } },
              total: { $sum: '$amount' },
              count: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
        ],
      },
    },
  ]);

  const totals = result.totals[0] || { total: 0, count: 0, average: 0 };
  res.json({
    total: round2(totals.total),
    count: totals.count,
    average: round2(totals.average),
    byCategory: result.byCategory.map((c) => ({ category: c._id, total: round2(c.total), count: c.count })),
    byMonth: result.byMonth.map((m) => ({ month: m._id, total: round2(m.total), count: m.count })),
  });
}

// GET /api/expenses/:id
export async function getExpense(req, res) {
  const expense = await Expense.findById(req.params.id).lean();
  if (!expense) throw new ApiError(404, 'Expense not found');
  res.json(expense);
}

// POST /api/expenses
export async function createExpense(req, res) {
  const expense = await Expense.create(req.validated);
  res.status(201).json(expense);
}

// PUT /api/expenses/:id
export async function updateExpense(req, res) {
  const expense = await Expense.findByIdAndUpdate(req.params.id, req.validated, {
    new: true,
    runValidators: true,
  }).lean();
  if (!expense) throw new ApiError(404, 'Expense not found');
  res.json(expense);
}

// DELETE /api/expenses/:id
export async function deleteExpense(req, res) {
  const expense = await Expense.findByIdAndDelete(req.params.id).lean();
  if (!expense) throw new ApiError(404, 'Expense not found');
  res.json({ message: 'Expense deleted', id: expense._id });
}
