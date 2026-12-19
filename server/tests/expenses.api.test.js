// Integration tests: real HTTP requests against the Express app and a real
// MongoDB database (MONGO_URI_TEST). The test database is wiped before each test.
import 'dotenv/config';
import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { Expense } from '../src/models/Expense.js';

process.env.NODE_ENV = 'test';
const TEST_URI = process.env.MONGO_URI_TEST || 'mongodb://127.0.0.1:27017/spendwise_test';
const app = createApp();

const sample = (overrides = {}) => ({
  title: 'Groceries',
  amount: 250.75,
  category: 'Food',
  date: '2025-03-10',
  note: 'Weekly shopping',
  ...overrides,
});

before(async () => {
  const conn = await connectDB(TEST_URI);
  // Safety net: never run destructive tests against a non-test database.
  assert.match(conn.name, /test/i, 'MONGO_URI_TEST must point to a database whose name contains "test"');
  await Expense.init(); // make sure indexes exist
});

beforeEach(async () => {
  await Expense.deleteMany({});
});

after(async () => {
  await Expense.db.dropDatabase();
  await disconnectDB();
});

describe('GET /api/health', () => {
  it('reports the database as connected', async () => {
    const res = await request(app).get('/api/health').expect(200);
    assert.deepEqual(res.body, { status: 'ok', database: 'connected' });
  });
});

describe('POST /api/expenses', () => {
  it('creates an expense and stores it in MongoDB', async () => {
    const res = await request(app).post('/api/expenses').send(sample()).expect(201);
    assert.equal(res.body.title, 'Groceries');
    assert.equal(res.body.amount, 250.75);
    assert.ok(res.body._id);

    const saved = await Expense.findById(res.body._id).lean();
    assert.equal(saved.category, 'Food');
    assert.equal(saved.date.toISOString(), '2025-03-10T00:00:00.000Z');
  });

  it('returns 400 with field details for invalid input and saves nothing', async () => {
    const res = await request(app)
      .post('/api/expenses')
      .send({ title: '', amount: 'abc', category: 'Pets', date: '' })
      .expect(400);
    assert.equal(res.body.error.message, 'Validation failed');
    assert.deepEqual(Object.keys(res.body.error.details).sort(), ['amount', 'category', 'date', 'title']);
    assert.equal(await Expense.countDocuments(), 0);
  });

  it('returns 400 for malformed JSON', async () => {
    const res = await request(app)
      .post('/api/expenses')
      .set('Content-Type', 'application/json')
      .send('{"title": ')
      .expect(400);
    assert.match(res.body.error.message, /not valid JSON/);
  });
});

describe('GET /api/expenses', () => {
  beforeEach(async () => {
    await Expense.insertMany([
      { title: 'Rent', amount: 12000, category: 'Housing', date: new Date('2025-01-01') },
      { title: 'Pizza', amount: 450, category: 'Food', date: new Date('2025-01-15'), note: 'friday treat' },
      { title: 'Bus pass', amount: 300, category: 'Transport', date: new Date('2025-02-02') },
      { title: 'Burger', amount: 220, category: 'Food', date: new Date('2025-02-20') },
    ]);
  });

  it('lists newest first with pagination info', async () => {
    const res = await request(app).get('/api/expenses').expect(200);
    assert.deepEqual(res.body.data.map((e) => e.title), ['Burger', 'Bus pass', 'Pizza', 'Rent']);
    assert.deepEqual(res.body.pagination, { page: 1, limit: 10, total: 4, totalPages: 1 });
  });

  it('filters by category, date range and search text', async () => {
    let res = await request(app).get('/api/expenses?category=Food').expect(200);
    assert.equal(res.body.data.length, 2);

    res = await request(app).get('/api/expenses?from=2025-01-15&to=2025-02-02').expect(200);
    assert.deepEqual(res.body.data.map((e) => e.title), ['Bus pass', 'Pizza']);

    res = await request(app).get('/api/expenses?search=TREAT').expect(200);
    assert.deepEqual(res.body.data.map((e) => e.title), ['Pizza']);
  });

  it('sorts and paginates', async () => {
    const res = await request(app).get('/api/expenses?sort=amount_desc&limit=2&page=2').expect(200);
    assert.deepEqual(res.body.data.map((e) => e.title), ['Bus pass', 'Burger']);
    assert.equal(res.body.pagination.totalPages, 2);
  });

  it('rejects invalid query parameters', async () => {
    const res = await request(app).get('/api/expenses?sort=price&limit=1000').expect(400);
    assert.ok(res.body.error.details.sort);
    assert.ok(res.body.error.details.limit);
  });
});

describe('GET /api/expenses/summary', () => {
  it('aggregates totals by category and month', async () => {
    await Expense.insertMany([
      { title: 'Apples', amount: 100.1, category: 'Food', date: new Date('2025-01-05') },
      { title: 'Bread', amount: 200.2, category: 'Food', date: new Date('2025-02-05') },
      { title: 'Cough syrup', amount: 50, category: 'Health', date: new Date('2025-02-06') },
    ]);
    const res = await request(app).get('/api/expenses/summary').expect(200);
    assert.equal(res.body.total, 350.3);
    assert.equal(res.body.count, 3);
    assert.deepEqual(res.body.byCategory[0], { category: 'Food', total: 300.3, count: 2 });
    assert.deepEqual(res.body.byMonth.map((m) => m.month), ['2025-01', '2025-02']);
  });

  it('returns zeros when there is no data', async () => {
    const res = await request(app).get('/api/expenses/summary').expect(200);
    assert.deepEqual(res.body, { total: 0, count: 0, average: 0, byCategory: [], byMonth: [] });
  });

  it('filters expenses by date range and includes end date', async () => {
    await Expense.insertMany([
      { title: 'Before range', amount: 100, category: 'Food', date: new Date('2025-01-15') },
      { title: 'Start date', amount: 50, category: 'Food', date: new Date('2025-02-01') },
      { title: 'Middle expense', amount: 75, category: 'Food', date: new Date('2025-02-15') },
      { title: 'End date (inclusive)', amount: 25, category: 'Food', date: new Date('2025-02-28T18:30:00Z') },
      { title: 'Day after', amount: 10, category: 'Food', date: new Date('2025-03-01') },
    ]);

    const res = await request(app)
      .get('/api/expenses/summary?from=2025-02-01&to=2025-02-28')
      .expect(200);

    // Only expenses from Feb 1 to Feb 28 (inclusive) should be counted
    assert.equal(res.body.total, 150); // 50 + 75 + 25
    assert.equal(res.body.count, 3);

    // End date is inclusive: the expense on Feb 28 IS included
    assert.deepEqual(res.body.byCategory.map((c) => c.category), ['Food']);

    // byMonth should only have 2025-02 (not 2025-01 or 2025-03)
    assert.deepEqual(res.body.byMonth.map((m) => m.month), ['2025-02']);
    // The end-date expense contributes to the February total
    assert.deepEqual(
      res.body.byMonth.find((m) => m.month === '2025-02').total,
      150
    );
  });
});

describe('single expense routes', () => {
  it('reads, updates and deletes an expense', async () => {
    const { body: created } = await request(app).post('/api/expenses').send(sample()).expect(201);

    const { body: fetched } = await request(app).get(`/api/expenses/${created._id}`).expect(200);
    assert.equal(fetched.title, 'Groceries');

    const { body: updated } = await request(app)
      .put(`/api/expenses/${created._id}`)
      .send(sample({ title: 'Groceries (edited)', amount: 300 }))
      .expect(200);
    assert.equal(updated.title, 'Groceries (edited)');
    assert.equal(updated.amount, 300);

    await request(app).delete(`/api/expenses/${created._id}`).expect(200);
    assert.equal(await Expense.countDocuments(), 0);
  });

  it('returns 400 for a malformed id', async () => {
    const res = await request(app).get('/api/expenses/not-an-id').expect(400);
    assert.match(res.body.error.message, /Invalid expense id/);
  });

  it('returns 404 for an id that does not exist', async () => {
    const missing = '64b7f0c2a1b2c3d4e5f60718';
    await request(app).get(`/api/expenses/${missing}`).expect(404);
    await request(app).put(`/api/expenses/${missing}`).send(sample()).expect(404);
    await request(app).delete(`/api/expenses/${missing}`).expect(404);
  });

  it('rejects an invalid update without changing the stored document', async () => {
    const { body: created } = await request(app).post('/api/expenses').send(sample()).expect(201);
    await request(app).put(`/api/expenses/${created._id}`).send(sample({ amount: -1 })).expect(400);
    const stored = await Expense.findById(created._id).lean();
    assert.equal(stored.amount, 250.75);
  });
});

describe('unknown routes', () => {
  it('return a JSON 404', async () => {
    const res = await request(app).get('/api/nope').expect(404);
    assert.match(res.body.error.message, /Route not found/);
  });
});
