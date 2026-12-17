import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { todayISO } from '../src/utils/format.js';
import { validateExpense } from '../src/utils/validateExpense.js';

const valid = { title: 'Coffee', amount: '120', category: 'Food', date: '2025-01-15', note: '' };

describe('client validateExpense', () => {
  it('accepts valid values', () => {
    assert.deepEqual(validateExpense(valid), {});
  });

  it('flags empty and invalid fields', () => {
    const errors = validateExpense({ title: ' ', amount: '', category: 'X', date: '', note: '' });
    assert.deepEqual(Object.keys(errors).sort(), ['amount', 'category', 'date', 'title']);
  });

  it('rejects zero, negative and future values', () => {
    assert.ok(validateExpense({ ...valid, amount: '0' }).amount);
    assert.ok(validateExpense({ ...valid, amount: '-3' }).amount);
    assert.ok(validateExpense({ ...valid, date: '2999-01-01' }).date);
    assert.equal(validateExpense({ ...valid, date: todayISO() }).date, undefined);
  });

  it('limits note length', () => {
    assert.ok(validateExpense({ ...valid, note: 'x'.repeat(301) }).note);
  });
});
