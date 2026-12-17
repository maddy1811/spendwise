// Fills the database with sample expenses for demos: `npm run seed`
import 'dotenv/config';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { Expense } from '../src/models/Expense.js';

function daysAgo(n) {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - n);
  return d;
}

const samples = [
  { title: 'Groceries - weekly', amount: 1850, category: 'Food', date: daysAgo(1), note: 'Vegetables, milk, rice' },
  { title: 'Metro card recharge', amount: 500, category: 'Transport', date: daysAgo(2) },
  { title: 'Electricity bill', amount: 2140.5, category: 'Utilities', date: daysAgo(4), note: 'November bill' },
  { title: 'Movie night', amount: 720, category: 'Entertainment', date: daysAgo(6) },
  { title: 'Pharmacy', amount: 365, category: 'Health', date: daysAgo(9) },
  { title: 'Rent', amount: 12000, category: 'Housing', date: daysAgo(15) },
  { title: 'Online course', amount: 1499, category: 'Education', date: daysAgo(20), note: 'React advanced patterns' },
  { title: 'Running shoes', amount: 3299, category: 'Shopping', date: daysAgo(27) },
  { title: 'Lunch with team', amount: 640, category: 'Food', date: daysAgo(33) },
  { title: 'Cab to airport', amount: 890, category: 'Transport', date: daysAgo(38) },
  { title: 'Internet bill', amount: 799, category: 'Utilities', date: daysAgo(45) },
  { title: 'Rent', amount: 12000, category: 'Housing', date: daysAgo(46) },
  { title: 'Birthday gift', amount: 1200, category: 'Other', date: daysAgo(52) },
  { title: 'Doctor consultation', amount: 600, category: 'Health', date: daysAgo(60) },
];

try {
  await connectDB(process.env.MONGO_URI);
  await Expense.deleteMany({});
  await Expense.insertMany(samples);
  console.log(`Seeded ${samples.length} expenses`);
} catch (err) {
  console.error('Seeding failed:', err.message);
  process.exitCode = 1;
} finally {
  await disconnectDB();
}
