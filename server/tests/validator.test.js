import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseListQuery, validateExpense } from '../src/validators/expenseValidator.js';

const valid = { title: 'Coffee', amount: 120, category: 'Food', date: '2025-01-15' };

describe('validateExpense', () => {
  it('accepts a valid payload and normalises it', () => {
    const { data, errors } = validateExpense({ ...valid, title: '  Coffee  ', amount: '120.456' });
    assert.deepEqual(errors, {});
    assert.equal(data.title, 'Coffee');
    assert.equal(data.amount, 120.46);
    assert.equal(data.note, '');
    assert.ok(data.date instanceof Date);
  });

  it('reports every invalid field at once', () => {
    const { errors } = validateExpense({ title: 'a', amount: -5, category: 'Pets', date: 'not-a-date' });
    assert.deepEqual(Object.keys(errors).sort(), ['amount', 'category', 'date', 'title']);
  });

  it('rejects dates in the future', () => {
    const future = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const { errors } = validateExpense({ ...valid, date: future });
    assert.match(errors.date, /future/);
  });

  it('rejects non-numeric and zero amounts', () => {
    for (const amount of ['abc', '', 0, null, true]) {
      assert.ok(validateExpense({ ...valid, amount }).errors.amount, `amount=${amount}`);
    }
  });

  it('drops unknown fields', () => {
    const { data } = validateExpense({ ...valid, _id: 'hack', createdAt: 'x' });
    assert.equal(data._id, undefined);
    assert.equal(data.createdAt, undefined);
  });

  it('handles a missing or non-object body', () => {
    assert.ok(validateExpense(undefined).errors.title);
    assert.ok(validateExpense([1, 2]).errors.title);
  });
});

describe('parseListQuery', () => {
  it('uses sensible defaults', () => {
    const { filter, sort, page, limit, errors } = parseListQuery({});
    assert.deepEqual(errors, {});
    assert.deepEqual(filter, {});
    assert.deepEqual(sort, { date: -1, _id: -1 });
    assert.equal(page, 1);
    assert.equal(limit, 10);
  });

  it('makes "to" inclusive of the whole day', () => {
    const { filter } = parseListQuery({ from: '2025-01-01', to: '2025-01-31' });
    assert.equal(filter.date.$lte.toISOString(), '2025-01-31T23:59:59.999Z');
  });

  it('escapes regex characters in search', () => {
    const { filter } = parseListQuery({ search: 'a.b(' });
    assert.equal(filter.$or[0].title.source, 'a\\.b\\(');
  });

  it('rejects bad values', () => {
    const { errors } = parseListQuery({ sort: 'price', page: '0', limit: '500', category: 'Pets', from: '2025-02-01', to: '2025-01-01' });
    assert.deepEqual(Object.keys(errors).sort(), ['category', 'limit', 'page', 'sort', 'to']);
  });
});
