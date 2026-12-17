# SpendWise: MERN Expense Tracker

SpendWise is a full-stack personal expense tracker built with **MongoDB, Express.js, React and Node.js**.

## The problem

Many students and young professionals don't know where their money goes each month. Banking apps show raw transactions, and spreadsheets take effort to keep up. SpendWise makes it quick to log an expense and immediately shows:

- how much you've spent in a period,
- which categories take the biggest share, and
- how your spending changes month to month.

## Features

| Area | What it does |
| --- | --- |
| **Expense CRUD** | Add, edit and delete expenses (title, amount, category, date, optional note) |
| **Search & filters** | Search by title or note (debounced), filter by category and date range, and sort by date or amount |
| **Pagination** | Server-side pagination, so the list stays fast as data grows |
| **Insights** | Total, count, average and top category, plus per-category share bars and a 6-month trend, all computed by a MongoDB aggregation pipeline |
| **Validation** | Checked on the client for instant feedback and again on the server (the source of truth), with the Mongoose schema as a third layer |
| **Error handling** | Consistent JSON error format, field-level messages shown next to the form inputs, plus network-failure and retry handling |
| **UX** | Responsive layout (desktop → mobile), loading states, toasts, delete confirmation and accessible labels / `aria-invalid` |

## Tech stack

- **Frontend:** React 18, Vite 6, plain CSS (no UI framework)
- **Backend:** Node.js (≥ 20), Express 5
- **Database:** MongoDB with Mongoose 8
- **Testing:** Node's built-in test runner (`node:test`) and Supertest
- **Tooling:** concurrently (runs API and client together), Code0 VS Code extension

## Architecture

```
┌──────────────────────┐   /api/* (Vite proxy in dev)   ┌───────────────────────────┐      ┌─────────┐
│  React (Vite) :5173  │ ─────────────────────────────▶ │  Express API :5000        │ ───▶ │ MongoDB │
│  components / hooks  │ ◀───────────── JSON ────────── │  routes → middleware →    │ ◀─── │         │
└──────────────────────┘                                 │  controllers → models     │      └─────────┘
                                                         └───────────────────────────┘
```

```
spendwise/
├── package.json              # root scripts: dev, test, seed, build
├── server/
│   ├── src/
│   │   ├── app.js            # builds the Express app (no listen, so tests can import it)
│   │   ├── server.js         # loads .env, connects to MongoDB, starts HTTP server
│   │   ├── config/db.js      # Mongoose connection helpers
│   │   ├── constants/        # categories and limits (single source of truth)
│   │   ├── models/Expense.js # schema, schema-level validation, indexes
│   │   ├── validators/       # request body + query-string validation (pure functions)
│   │   ├── middleware/       # validation middleware, 404 and central error handler
│   │   ├── controllers/      # request handlers (list, summary, CRUD)
│   │   ├── routes/           # URL → middleware → controller mapping
│   │   └── utils/ApiError.js # error class carrying an HTTP status + field details
│   ├── scripts/seed.js       # sample data for demos
│   └── tests/                # unit tests (validators) + API integration tests
└── client/
    ├── src/
    │   ├── App.jsx           # state, data fetching, top-level layout
    │   ├── api/              # fetch wrapper (ApiError) + expense endpoints
    │   ├── components/       # ExpenseForm, ExpenseList, ExpenseFilters, SummaryCards, ...
    │   ├── hooks/useDebounce.js
    │   └── utils/            # formatting + client-side validation
    └── tests/                # client validation tests
```

### Key design decisions

- **`app.js` is separate from `server.js`.** The app can be tested with Supertest without opening a port or connecting to the real database.
- **Validation in layers.** The client validates for UX. The server validator whitelists fields, so a client can't set `_id` or `createdAt`, and it normalises values (trims text, rounds amounts to 2 decimals). Mongoose schema rules are the final safety net.
- **One error shape:** `{ "error": { "message", "details?" } }`. The React form maps `details` straight onto its fields.
- **Express 5** forwards errors thrown in async handlers to the error middleware, so controllers need no try/catch boilerplate.
- **Summary in one query.** `$facet` computes totals, the per-category split and the monthly trend in a single aggregation round-trip.
- **Indexes** on `{date}` and `{category, date}` match the most common filters and sort.
- **Stale requests are aborted** with `AbortController` when filters change, so fast typing never shows outdated results.
- **Dates** are stored as UTC midnight and formatted in UTC, which avoids off-by-one-day bugs across time zones.

## API reference

Base URL: `http://localhost:5000/api`

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/health` | API and database status |
| GET | `/categories` | Allowed categories |
| GET | `/expenses` | List. Query: `search`, `category`, `from`, `to` (YYYY-MM-DD, inclusive), `sort` (`date_desc` \| `date_asc` \| `amount_desc` \| `amount_asc`), `page`, `limit` (1-100) |
| GET | `/expenses/summary` | Totals, `byCategory`, `byMonth`. Query: `from`, `to` |
| GET | `/expenses/:id` | Get one expense |
| POST | `/expenses` | Create an expense |
| PUT | `/expenses/:id` | Replace an expense |
| DELETE | `/expenses/:id` | Delete an expense |

Example body:

```json
{ "title": "Groceries", "amount": 250.75, "category": "Food", "date": "2025-03-10", "note": "Weekly shopping" }
```

Status codes: `200`/`201` success, `400` validation or malformed id/JSON, `404` not found, `413` body too large, `500` unexpected error.

## Setup and installation

**Prerequisites:** Node.js 20+ and MongoDB, either running locally on `mongodb://127.0.0.1:27017` or a MongoDB Atlas connection string.

```bash
git clone https://github.com/maddy1811/spendwise.git
cd spendwise
npm run install:all                  # installs root, server and client dependencies
cp server/.env.example server/.env   # then edit MONGO_URI if needed
```

`server/.env`:

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `5000` | API port |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/spendwise` | Main database |
| `MONGO_URI_TEST` | `mongodb://127.0.0.1:27017/spendwise_test` | Test database (wiped by tests; its name must contain "test") |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Allowed CORS origin(s), comma-separated |

## Running the application

```bash
npm run seed   # optional: load 14 sample expenses
npm run dev    # starts API (:5000) and React app (:5173) together
```

Open **http://localhost:5173**.

To run the parts separately: `npm run dev --prefix server` and `npm run dev --prefix client`.
For a production build of the frontend: `npm run build` (output in `client/dist`).

## Testing

```bash
npm test
```

- **Server unit tests** (`server/tests/validator.test.js`) cover body validation, normalisation, field whitelisting, and query parsing (defaults, inclusive end dates, regex escaping, invalid values).
- **API integration tests** (`server/tests/expenses.api.test.js`) send real HTTP requests to a real MongoDB test database. They verify the create → read → update → delete workflow, that data is actually saved in MongoDB, filtering, sorting, pagination, aggregation results, and every error path: 400 with field details, malformed JSON, bad ids, 404s, and that invalid updates leave stored data unchanged.
- **Client tests** (`client/tests`) cover the form's validation rules.

Current result: **25 server tests and 4 client tests passing.**

Manual checks: add/edit/delete flows, search while typing, invalid date range, emptying the last page after a delete, and the API being stopped (error banner + Retry).

### Bugs found and edge cases handled

- **Bug: fixtures broke a model rule.** The aggregation test first used one-letter titles (`'A'`). The model correctly rejected them (minimum 2 characters), so I fixed the fixture. This confirmed that schema validation also applies to `insertMany`.
- **Edge case: inclusive end date.** Comparing `to=2025-01-31` against midnight would drop expenses on the 31st. A plain date in `to` therefore means "until the end of that day", and a unit test covers it.
- **Edge case: empty page after delete.** Deleting the only item on the last page would leave an empty list. The app steps back to the last valid page instead.

## Screenshots

> _Add screenshots to `docs/screenshots/` and they will appear here._

| Dashboard | Editing & validation | Mobile |
| --- | --- | --- |
| ![Dashboard](docs/screenshots/dashboard.png) | ![Validation](docs/screenshots/validation.png) | ![Mobile](docs/screenshots/mobile.png) |

Demo video: _link here_

## AI development experience (Code0)

> _Fill this in with your real Code0 sessions: what you asked, what it produced, what you checked yourself, and what you kept or changed._

| # | Task | How Code0 helped | What I verified independently | Outcome |
| --- | --- | --- | --- | --- |
| 1 | _e.g. Designing the summary aggregation_ | | | |
| 2 | _e.g. Writing API integration tests_ | | | |
| 3 | _e.g. Debugging the date-range filter_ | | | |
| 4 | _e.g. Refactoring the form's error handling_ | | | |
| 5 | | | | |

## Known limitations

- **Single user, no authentication.** All expenses are shared. Next step: JWT auth and a `userId` field on each expense, scoped in every query.
- **One currency (INR).** No multi-currency support or conversion.
- **Search uses a case-insensitive regex.** That's fine for personal-scale data; a MongoDB text index or Atlas Search would scale better.
- **Skip/limit pagination** slows down on very large collections; cursor-based pagination would fix that.
- **Category list is duplicated** in the client `constants.js` (the API exposes `/api/categories`, but the client doesn't fetch it yet).
- **No budgets or recurring expenses yet**, and no React component tests (only client validation logic is unit-tested).
