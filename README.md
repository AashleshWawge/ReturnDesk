# ReturnDesk

A full-stack returns and replacements support desk built with **Next.js (App Router)**, **Tailwind CSS**, **Express**, **Knex.js**, and **PostgreSQL (Neon)**.

* **Live Application:** https://return-desk-lac.vercel.app/
* **Backend API:** https://returndesk-7bkh.onrender.com

---

## Tech Stack

* **Frontend:** Next.js (App Router), React, Tailwind CSS, Axios (deployed on **Vercel**)
* **Backend:** Node.js, Express, Knex.js, `pg` (deployed on **Render**)
* **Database:** PostgreSQL (hosted on **Neon**)

---

## Setup From a Clean Machine

### Prerequisites
* Node.js (v18+)
* PostgreSQL (local instance or Neon `DATABASE_URL`)

### 1. Clone the Repository
```bash
git clone https://github.com/AashleshWawge/ReturnDesk.git
cd ReturnDesk
```

### 2. Backend & Database Setup
```bash
cd backend
npm install
cp .env.example .env
```
Update `backend/.env` with your PostgreSQL connection string (`DATABASE_URL` and optional `DATABASE_URL_UNPOOLED` for migrations) or local `DB_*` credentials. If running locally, create the database first:
```bash
createdb -U postgres returndesk
```
Run migrations and seed the database (populates 35 return requests across all statuses and reasons, with notes):
```bash
npm run db:migrate
npm run db:seed
```
Start the backend server (runs on `http://localhost:5000`):
```bash
npm run dev
```

### 3. Frontend Setup
In a new terminal:
```bash
cd frontend
npm install
cp .env.example .env.local
```
Ensure `NEXT_PUBLIC_API_URL=http://localhost:5000/api` is set in `frontend/.env.local`, then start the frontend (runs on `http://localhost:3000`):
```bash
npm run dev
```

---

## Design Decisions

* **Two-table schema (`return_requests` + `request_notes`):** `return_requests` stores the lifecycle state and snapshot customer/order/item details, while `request_notes` is an append-only child table with `ON DELETE RESTRICT` so notes are never edited, deleted, or orphaned.
* **Database + Server Rule Enforcement:**
  * All 5 business rules (strict status transitions, approval resolution/refund validation, one live request per order + item, post-decision edit lock, and soft-delete rules) are enforced in `backend/services/requestService.js`.
  * Rule 3 is also enforced at the database level via a PostgreSQL partial unique index (`uq_live_request_per_item` on `(LOWER(TRIM(order_number)), LOWER(TRIM(item_name))) WHERE status NOT IN ('Rejected', 'Completed') AND deleted_at IS NULL`).
* **Pooled vs Direct Connections:** Application queries use Neon's pooled `DATABASE_URL`, while Knex CLI migrations use `DATABASE_URL_UNPOOLED` directly.
* **Dedicated Transition Endpoint (`POST /api/requests/:id/transition`):** Separating lifecycle transitions from `PATCH /api/requests/:id` keeps state-machine and resolution validation explicit and prevents accidental status overwrites.
* **Consistent JSON Errors:** Refused actions return appropriate HTTP status codes (`400`, `404`, `409`, `422`) with `{ error: { code, message, details? } }`, and the frontend surfaces every error directly in the UI.
* **Server-Side Querying:** Search (`q` across customer, order number, and reference), status/reason filters, sorting, and pagination all run in PostgreSQL via Knex.

---

## Assumptions

* **Currency (`₹` INR):** Considering the customer base is in India, refund amounts are recorded and displayed in Indian Rupees (`₹`).
* **Customer Contact Validation:** New and edited requests validate `customer_contact` as a `@gmail.com` email address.
* **Reference Format:** System-generated references use `RD-${1000 + id}` assigned atomically inside the creation transaction.

---

## Status & Time Spent

* **Completed:** Database schema, migrations, seed script (35 requests + 26 notes), Express REST API with all 5 business rules enforced, responsive Next.js + Tailwind UI (down to `375px`), and live deployment on Vercel + Render + Neon.
* **Time Spent:** ~4.5 hours.
