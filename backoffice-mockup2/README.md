# VAN Sales Backoffice – Mockup

A **professional, working mockup** of the VAN Sales backoffice portal aligned with the full feature plan. Built with HTML, CSS, and JavaScript. Data is stored in `database.js` (in-memory with optional `localStorage` persist).

## Features

- **Modern UI**: Plus Jakarta Sans, Lucide icons, card-based layout, sectioned sidebar, subtle shadows
- **Charts**: Dashboard shows Sales trend (bar, last 7 days) and Orders by status (doughnut)
- **Form validation**: Required fields, numbers, min/max; inline error messages
- **Complete data flow**: Add customer → Invoices/Payments; Add invoice → Dashboard, Record payment; Record payment → remaining amount and customer balance updated
- **Plan-aligned screens**:
  - **Execution**: Live rep status, event alerts, visit status, session log
  - **Planning**: Territories, Routes (planning, route vs actual, workload), Targets & KPIs (targets, performance)
  - **Customers**: List/add/edit, New account approval, Visit plans
  - **Finance**: Invoices, Payments, **Collections & receivables** (aging), **Reconciliation**, **Cash & float**
  - **Products & stock**: Product catalog, Customer pricing, Promotions, **Inventory** (multi-location, returns, stock count, lost sales), Transfers
  - **Control**: Exceptions (with Resolve workflow), **Audit & compliance** (audit trail, compliance reports), Reports, EOD Reports
  - **Admin**: Portal users, Configuration, Mobile app users, Admin audit log

## How to run

1. **Option A – Static server (recommended)**  
   From the project root:
   ```bash
   npx serve backoffice-mockup
   ```
   Then open the URL shown (e.g. http://localhost:3000).

2. **Option B – Open file**  
   Open `backoffice-mockup/index.html` in a browser. Some features (e.g. ES modules or external scripts) may behave better with a local server.

## Login (demo)

- **admin** / **admin**
- **manager** / **manager**
- **viewer** / **viewer**

## Data flow across pages

Data entered in one place appears on related screens so the mockup behaves like a working application:

- **Customers:** Add/Edit in Customers (or after New account approval) → list updates; same customer appears in Invoices (customer dropdown), Record payment (invoice dropdown), Visit plans (customer dropdown), and Pricing (customer dropdown).
- **Invoices:** Add invoice → Invoices list, Dashboard recent activity, Payments “Record payment” (invoice dropdown), Collections & receivables (aging), and Reconciliation (when payment is linked).
- **Payments:** Record payment → Payments list and Dashboard; invoice **remaining amount** and customer **balance** decrease; Reconciliation list and Collections aging update.
- **Territories / Routes / Targets:** Territory rep assignment drives Workload and route planning; targets feed Targets & KPIs Performance tab. Add route → Route planning list; Set target → Targets list and Performance.
- **Products:** Add/Edit product → Product catalog and Pricing (item dropdown). **Pricing:** Add/Edit → Pricing list. **Promotions:** Add/Edit → Promotions list.
- **Reconciliation:** Mark payment reconciled → Reconciliation list shows “Reconciled” and bank ref. **Cash & float:** Record closing → Float list shows closing/actual and status.
- **Visit plans:** Add/Edit → Visit plans list. **Exceptions:** Resolve → status “Resolved” in Exceptions list.

## Data persistence

The mock database saves to `localStorage` when you add or update data. Refreshing the page keeps your changes. Clear site data for this origin to reset.

## Tech stack (mockup)

- **HTML5** – Semantic layout, single-page app with hash routing
- **CSS3** – Variables, Grid, Flexbox, responsive layout
- **JavaScript** – Vanilla JS; no framework
- **Chart.js** – Bar and doughnut charts
- **Lucide** – Icons
- **Google Fonts** – Plus Jakarta Sans
