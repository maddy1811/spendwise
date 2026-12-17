import mongoose from 'mongoose';
import { CATEGORIES, MAX_AMOUNT, MAX_NOTE_LENGTH, TITLE_MAX, TITLE_MIN } from '../constants/categories.js';

// The schema rules are a second line of defence: requests are validated
// before they reach the database, but the model never trusts its callers.
const expenseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [TITLE_MIN, `Title must be at least ${TITLE_MIN} characters`],
      maxlength: [TITLE_MAX, `Title must be at most ${TITLE_MAX} characters`],
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0.01, 'Amount must be greater than 0'],
      max: [MAX_AMOUNT, `Amount cannot exceed ${MAX_AMOUNT}`],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: { values: CATEGORIES, message: 'Invalid category: {VALUE}' },
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
    },
    note: {
      type: String,
      trim: true,
      default: '',
      maxlength: [MAX_NOTE_LENGTH, `Note must be at most ${MAX_NOTE_LENGTH} characters`],
    },
  },
  { timestamps: true, versionKey: false }
);

// Most queries filter by date range and/or category and sort by date.
expenseSchema.index({ date: -1 });
expenseSchema.index({ category: 1, date: -1 });

export const Expense = mongoose.model('Expense', expenseSchema);
