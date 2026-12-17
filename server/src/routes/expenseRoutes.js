import { Router } from 'express';
import {
  createExpense,
  deleteExpense,
  getExpense,
  getSummary,
  listExpenses,
  updateExpense,
} from '../controllers/expenseController.js';
import { validateExpenseBody, validateObjectId } from '../middleware/validate.js';

const router = Router();

// Runs for every route that has an :id segment.
router.param('id', validateObjectId);

router.route('/').get(listExpenses).post(validateExpenseBody, createExpense);

// Must be declared before '/:id', otherwise "summary" would be treated as an id.
router.get('/summary', getSummary);

router
  .route('/:id')
  .get(getExpense)
  .put(validateExpenseBody, updateExpense)
  .delete(deleteExpense);

export default router;
