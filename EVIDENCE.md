# ShopLedger architecture and verification evidence

## Architecture

ShopLedger is a single-process Node.js/Express application backed by a JSON file. `server.js` mounts four route modules under `/api`, serves the static POS frontend from `public/`, and provides a printable invoice route. Business logic is divided into CommonJS modules under `lib/`: inventory, order lifecycle, pricing, GST, coupons, customer ledger, reporting, dates, persistence, and invoice rendering. `config.js` holds the port, shop metadata, GST slabs, inventory defaults, and coupons. `data/db.json` is the application database and seed data. There is no database server, migration framework, or pre-existing test suite.

### Request flow

`public/index.html` and `public/js/app.js` make browser requests to Express routes. Routes read the JSON database through `lib/store.js`, call domain helpers, and persist mutations by rewriting the full JSON file. Order creation calculates prices and tax, checks/deducts inventory, optionally updates Khata, records audit activity, and writes the order. Reports aggregate the same JSON records; the GST reconciliation compares order ledger figures with `lib/invoice.js` calculations.

## API endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/products` | List/search products and stock availability; accepts `category` and `search`. |
| GET | `/api/coupons` | List active coupon definitions. |
| GET | `/api/orders` | List orders; accepts `status`, `search`, `from`, and `to`. |
| GET | `/api/orders/:id` | Fetch one order. |
| POST | `/api/orders` | Create order; body includes `items`, optional `coupon`, `paymentMode`, `customer`, `customerId`, and `status`. |
| POST | `/api/orders/:id/cancel` | Cancel an order and reverse inventory/Khata effects. |
| GET | `/api/customers` | List customer ledger balances and recent settlements. |
| POST | `/api/customers/:id/settle` | Record a Khata settlement; body accepts `amount`, `mode`, and `note`. |
| GET | `/api/reports/dashboard` | Dashboard metrics, shop profile, and recent audit log. |
| GET | `/api/reports/gst-reconciliation` | Compare order ledger and invoice calculations. |
| POST | `/api/pricing/preview` | Preview cart totals and coupon validation; body accepts `items` and `coupon`. |
| GET | `/api/admin/export` | Export the complete JSON database when the configured admin key is supplied as `key`. |
| GET | `/orders/:id/invoice` | Printable HTML invoice for an order. |

Static files under `/` are served by Express; there is no explicit API reset endpoint despite the stale comment in `config.js` mentioning one.

## File inventory

| File | Role |
| --- | --- |
| `.gitignore` | Ignores dependencies, OS metadata, and temporary database files. |
| `config.js` | Runtime, shop, tax, inventory, and coupon configuration. |
| `package.json` | Application metadata, scripts, and Express/body-parser dependencies. |
| `server.js` | Express application setup and invoice route. |
| `data/db.json` | JSON database and seed records. |
| `routes/products.js` | Product and coupon read endpoints. |
| `routes/orders.js` | Order read/create/cancel endpoints. |
| `routes/customers.js` | Customer and settlement endpoints. |
| `routes/reports.js` | Dashboard, reconciliation, price preview, and export endpoints. |
| `lib/store.js` | JSON persistence and audit log updates. |
| `lib/inventory.js` | Sellable stock checks, deductions, release, and inventory summary. |
| `lib/orders.js` | Order creation, lookup, cancellation, and filtering. |
| `lib/pricing.js` | Subtotal, discount, line tax, and total calculations. |
| `lib/tax.js` | GST slab lookup and CGST/SGST split. |
| `lib/coupons.js` | Coupon lookup, validation, discount calculation, and listing. |
| `lib/ledger.js` | Khata balances, credit checks, and settlement records. |
| `lib/reports.js` | Dashboard aggregates and GST reconciliation. |
| `lib/dates.js` | Indian date formatting, filtering keys, and fiscal year calculation. |
| `lib/invoice.js` | Invoice figures and HTML rendering. |
| `public/index.html` | POS, order register, ledger, reconciliation, and inventory interface. |
| `public/css/style.css` | Frontend styling. |
| `public/js/app.js` | Browser API client and interface behavior. |
| `test/core.test.js` | Regression tests for core domain behavior. |
| `EVIDENCE.md` | This architecture and verification record. |

## Bugs found and fixes made

- Inventory validation rejected orders whose quantity exactly equaled sellable stock, and duplicate lines for one SKU were checked separately. Checks now allow exact availability and aggregate requested units by product.
- Cancellation searched for `productId` even though order line items store `id`; cancellation also reduced reservations instead of returning deducted physical units. It now restores stock by item ID.
- Settlement amounts from the browser arrived as strings and were added directly to the cumulative total, risking string concatenation and invalid numeric values. Amounts are now converted, checked for finite positive values, and rounded before ledger updates.
- Invoice totals used a separate tax and coupon formula from order pricing. Invoice calculations now use the shared pricing module, including product HSN rates and post-discount taxable values. The seeded eight non-cancelled orders reconcile with zero mismatches.
- Date range filtering compared `DD/MM/YYYY` strings lexicographically, which gives incorrect chronological results. Date keys now normalize to sortable `YYYYMMDD`; order sorting uses those keys. Fiscal-year extraction was updated for the normalized representation.
- Order creation accepted malformed item containers, silently converted invalid quantities to one, allowed arbitrary payment/status values, and ignored invalid customer IDs. It now validates these inputs and returns 400 errors.
- The declared test command always failed because it was a placeholder. It now runs Node's built-in test runner, with five regression tests covering the corrected behavior.

## Verification

- `npm.cmd test`: **passed**, 5 tests, 0 failures.
- `node --check` on `server.js`, `routes/orders.js`, `lib/invoice.js`, `lib/inventory.js`, and `lib/ledger.js`: **passed**.
- Reconciliation against `data/db.json`: **8 orders checked, 0 mismatches, total delta 0**.
- HTTP startup and endpoint smoke checks: **not run**. This workspace has no `node_modules/express`; dependency installation did not complete in the restricted environment. The core tests use only Node built-ins and can run without installing dependencies.

## Scope note

This review covers all repository source files and the seeded database. It addresses the substantiated transaction and calculation defects above. It is not a formal security audit, load test, or external tax/accounting certification. Persistence is synchronous whole-file JSON rewriting and is not safe for concurrent writers or crash-atomic updates; replacing it with transactional storage is a separate architectural change.
