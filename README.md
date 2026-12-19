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
    │   ├── hooks/            # useDebounce, useCategories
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

Current result: **26 server tests and 4 client tests passing.**

Manual checks: add/edit/delete flows, search while typing, invalid date range, emptying the last page after a delete, and the API being stopped (error banner + Retry).

### Bugs found and edge cases handled

- **Bug: fixtures broke a model rule.** The aggregation test first used one-letter titles (`'A'`). The model correctly rejected them (minimum 2 characters), so I fixed the fixture. This confirmed that schema validation also applies to `insertMany`.
- **Edge case: inclusive end date.** Comparing `to=2025-01-31` against midnight would drop expenses on the 31st. A plain date in `to` therefore means "until the end of that day", and both a unit test and an API test cover it.
- **Edge case: empty page after delete.** Deleting the only item on the last page would leave an empty list. The app steps back to the last valid page instead.

## Screenshots

| Dashboard | Editing & validation | Mobile |
| --- | --- | --- |
| ![Dashboard](docs/screenshots/dashboard.png) | ![Validation](docs/screenshots/validation.png) | ![Mobile](docs/screenshots/mobile.png) |

## AI development experience (Code0)

I used the [Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) for the work below.

### Task 1: Understanding the summary aggregation

- **What I asked:** to explain `getSummary` step by step, including what `$facet` does and why it is used instead of three separate queries. I then asked what the summary returns for a date range with no expenses.
- **How Code0 helped:** it found the function, read the controller and the validator it depends on, and walked through the pipeline. For an empty range, it explained that `$group` outputs no documents, so `result.totals` is `[]` and the `|| { total: 0, count: 0, average: 0 }` fallback is what produces the zeros.
- **How it was checked:** filtering the running app to 1–31 January 2020, a period with no expenses, showed a total of ₹0.00, 0 expenses, no top category and no errors.
- **Outcome:** no code change was needed. The fallback already handles an empty result, and the API test "returns zeros when there is no data" covers that response.

| Explaining `getSummary` | Empty date range |
| --- | --- |
| ![Code0 explaining getSummary](docs/screenshots/code0-1-explain.png) | ![Code0 on an empty date range](docs/screenshots/code0-1-empty-range.png) |

### Task 2: Testing the summary date range

- **What I asked:** to add an integration test for `GET /api/expenses/summary` with `from` and `to`, proving that the end date is inclusive.
- **How Code0 helped:** it added a test with expenses before, on the edges of, inside and after the range, checked the total, count and months, and ran the test suite.
- **How it was checked:** the end-of-day logic in `buildDateFilter` was disabled to see whether the test would fail. Code0's version still passed, because its end-date expense was stored at exactly midnight, which is in range even without that logic.
- **Outcome:** the end-date expense was moved to 18:30 UTC. The test now fails when the logic is disabled and passes when it is restored.

| Prompt and generated test | Result |
| --- | --- |
| ![Code0 adding the summary test](docs/screenshots/code0-2-prompt.png) | ![Code0 summary of the new test](docs/screenshots/code0-2-result.png) |

### Task 3: Loading categories from the API

- **What I asked:** to make the form and filter dropdowns load categories from `GET /api/categories`, with the existing list as a fallback and no new libraries.
- **How Code0 helped:** it traced how categories were used across the client and server, added a `fetchCategories` API helper, and made the filter dropdown load from it with a fallback. Its first draft had a wrong URL (`/api/api/categories`) and a missing import, which it then corrected.
- **How it was checked:** review showed that the form dropdown had not been changed and that the filter list was empty until the API replied. After the fix, both dropdowns were checked in the browser with the API running, with the API unreachable, and against a stub API that returned an extra category.
- **Outcome:** the loading logic moved into a `useCategories` hook used once in `App.jsx`, so both dropdowns and the form validation share one list. It starts with the built-in list, so the dropdowns are never empty. All three browser checks passed.

| Prompt | Code0's first draft |
| --- | --- |
| ![Code0 prompt for loading categories](docs/screenshots/code0-3-prompt.png) | ![Code0's first draft of the filter change](docs/screenshots/code0-3-change.png) |

## Known limitations

- **Single user, no authentication.** All expenses are shared. Next step: JWT auth and a `userId` field on each expense, scoped in every query.
- **One currency (INR).** No multi-currency support or conversion.
- **Search uses a case-insensitive regex.** That's fine for personal-scale data; a MongoDB text index or Atlas Search would scale better.
- **Skip/limit pagination** slows down on very large collections; cursor-based pagination would fix that.
- **The client keeps a fallback category list** in `constants.js`. The dropdowns use `/api/categories`, but the fallback and the category colours still need updating by hand when categories change.
- **No budgets or recurring expenses yet**, and no React component tests (only client validation logic is unit-tested).
