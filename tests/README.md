# FreshFlow Automated Test Suites

Automated tests are organized alongside each workspace package so Vitest resolves their respective runtimes (`node` + `supertest` + `mongodb-memory-server` on the backend, and `jsdom` + `@testing-library/react` on the frontend):

- **Backend API & Business Logic Tests**: `server/tests/`
  - `authAndRbac.test.ts` — Registration, bcrypt hashing, duplicate email checks, login, RBAC enforcement, admin vendor approval gate.
  - `inventoryAndProducts.test.ts` — Product CRUD ownership checks, batch procurement, low-stock detection, near-expiry rule-based discounts, wastage recording.
  - `orders.test.ts` — Server-side totals, atomic stock deduction, insufficient-stock rejection, duplicate idempotency protection, single-restoration cancellation.
- **Frontend UI & Route Guard Tests**: `client/src/__tests__/`
  - `authForms.test.tsx` — Form validation, demo fill, vendor fields toggle, submission.
  - `productAndCart.test.tsx` — Discount display, cart additions, quantity controls, delivery threshold calculation.
  - `protectedRoutes.test.tsx` — Unauthenticated redirects and cross-role access prevention.

Run all suites from the repository root:

```bash
npm test
```
