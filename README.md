# ReturnDesk

ReturnDesk is a support tool for handling product returns and replacements. It is built with **Next.js (App Router)**, **Tailwind CSS**, **Express**, **Knex.js**, and **PostgreSQL (Neon)**.

* **Live App:** https://return-desk-lac.vercel.app/

* **Backend API:** https://returndesk-7bkh.onrender.com

*Note: The backend runs on Render's free plan. If it has been idle for a while, the first request may take a few seconds to wake up. You can also click the **API Status / Wake** button in the top header to ping `/api/health` and wake the backend.*

## Tech Stack

* **Frontend:** Next.js (App Router), React, Tailwind CSS, Axios (hosted on Vercel)

* **Backend:** Node.js, Express, Knex.js, `pg` (hosted on Render)

* **Database:** PostgreSQL (hosted on Neon)

## How to Run Locally

### What You Need

* Node.js (v18 or higher)

* PostgreSQL (local setup or a Neon `DATABASE_URL`)

### 1. Clone the Project

```
git clone https://github.com/AashleshWawge/ReturnDesk.git
cd ReturnDesk

```

### 2. Set Up the Backend and Database

```
cd backend
npm install
cp .env.example .env

```

Open `backend/.env` and fill in your database details. All required variables are listed in `backend/.env.example` (`PORT`, `NODE_ENV`, `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_SSL`, `CORS_ORIGIN`).

If you are using a local PostgreSQL database, create it first:

```
createdb -U postgres returndesk

```

Run the database migrations and seed script (this adds 35 sample return requests across all statuses and reasons, plus 26 notes):

```
npm run db:migrate
npm run db:seed

```

`npm run db:seed` clears existing rows and resets IDs inside a transaction, so you can safely run it again anytime.

Start the backend server (`http://localhost:5000`):

```
npm run dev

```

### 3. Set Up the Frontend

Open a new terminal window:

```
cd frontend
npm install
cp .env.example .env.local

```

Make sure `NEXT_PUBLIC_API_URL=http://localhost:5000/api` is set in `frontend/.env.local` (see `frontend/.env.example`), then start the frontend (`http://localhost:3000`):

```
npm run dev

```

## Key Design Choices

* **Two database tables (`return_requests` and `request_notes`):** Since this app does not have a separate store catalog or order system, I kept the database simple with two tables. `return_requests` stores the return details as they were entered at the time, and `request_notes` stores notes in a separate table with `ON DELETE RESTRICT` so notes stay in order and cannot be edited, deleted, or left without a parent request.

* **All 5 business rules checked on the server:** Status changes, approval/refund rules, duplicate active requests, locked edits after a decision, and soft-delete rules are all checked in `backend/services/requestService.js`. To stop duplicate active requests for the same order and item even if two requests happen at the same time, I also added a partial unique index (`uq_live_request_per_item` on `(LOWER(TRIM(order_number)), LOWER(TRIM(item_name)))` where `status NOT IN ('Rejected', 'Completed') AND deleted_at IS NULL`).

* **Separate endpoint for status changes (`POST /api/requests/:id/transition`):** Moving a request to a new status is handled in its own route instead of `PATCH /api/requests/:id`. This keeps status and refund checks separate from editing customer or item details.

* **Clear JSON errors and database-level filtering:** When an action is not allowed, the API returns a proper HTTP status code (`400`, `404`, `409`, `422`) with `{ error: { code, message, details? } }`, and the UI shows that error to the user. Search (`q` across customer, order number, and reference), filters, sorting, and pagination all run directly in PostgreSQL through Knex.

## Assumptions

* **Currency:** Refund amounts are in Indian Rupees (`₹`).

* **Customer contact:** New and edited requests check that `customer_contact` is a `@gmail.com` email address.

* **Reference IDs:** Each request gets a reference like `RD-1001` (`RD-${1000 + id}`) right after it is created inside the same transaction.

## What Is Done, What Is Next & Time Spent

* **Done:** Two-table PostgreSQL schema and migrations, seed script (35 requests and 26 notes), Express API with all 5 business rules enforced, server-side search/filter/sort/pagination, responsive UI that works down to `375px` (including a header **API Status / Wake** button for `/api/health`), and live deployment on Vercel, Render, and Neon.

* **Time spent:** \~5 hours.