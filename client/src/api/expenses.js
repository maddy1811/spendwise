import { request } from './client.js';

export const fetchExpenses = (params, signal) => request('/expenses', { params, signal });

export const fetchSummary = (params, signal) => request('/expenses/summary', { params, signal });

export const createExpense = (expense) => request('/expenses', { method: 'POST', body: expense });

export const updateExpense = (id, expense) => request(`/expenses/${id}`, { method: 'PUT', body: expense });

export const deleteExpense = (id) => request(`/expenses/${id}`, { method: 'DELETE' });

export const fetchCategories = (signal) => request('/categories', { signal });
