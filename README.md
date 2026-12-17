# FreshFlow — Smart Fruit Marketplace & Vendor Management Platform

> **"Smarter Inventory. Fresher Produce. Better Business."**

FreshFlow is a full-stack TypeScript web application that transforms a traditional static fruit vendor website (**Digital Fruit Vendor / FreshFruits**, founded by Mojala Srinivasrao) into a scalable multi-vendor fruit marketplace with batch-level inventory intelligence, rule-based shelf-life clearance recommendations, role-based access control, and real-time analytics.

---

## 1. Project Overview

FreshFlow connects local fruit growers and neighborhood vendors directly with households through a modern SaaS-grade marketplace and operational management portal.

- **Public Marketplace**: Search, filter, sort, browse seasonal collections, and inspect produce origin and real-time stock.
- **Customer Portal**: Persistent shopping cart, wishlist, saved delivery addresses, checkout (Cash on Delivery & clearly labeled Simulated Online Payment), order status tracking, cancellations, and issue reporting.
- **Vendor Workspace**: Product CRUD with image uploads, order fulfillment lifecycle, procurement batch management, rule-based near-expiry discount recommendations, wastage logging, and Recharts sales analytics.
- **Admin Governance Console**: Vendor approval workflow, user account suspension/reactivation, platform-wide orders/products/complaints monitoring, and security audit logs.

---

## 2. Problem Statement

Traditional fruit vending faces critical operational challenges:

1. **Perishability & Post-Harvest Spoilage**: Without batch-level expiry tracking, ripe fruit spoils before vendors notice and discount it.
2. **Manual Ledger Blind Spots**: Paper tracking hides true cost vs. retail inventory valuation, wastage rates, and top-selling items.
3. **Limited Customer Reach**: Local vendors lack an online storefront with real-time stock accuracy and structured order fulfillment.

---

## 3. Solution

FreshFlow digitizes the entire fruit supply workflow:

- **Batch-Wise Procurement & FEFO Dispatch**: Every procurement lot tracks `procurementDate`, `expectedExpiryDate`, `costPrice`, `sellingPrice`, and `remainingQuantity`. Orders automatically deduct from earliest-expiring non-expired batches (**First-Expired, First-Out**).
- **Rule-Based Smart Inventory Engine (Deterministic Business Logic)**: Evaluates remaining shelf-life against configurable vendor thresholds (`lowStockThreshold`, `nearExpiryDaysThreshold`, `promoDiscountRules`) and recommends exact clearance discounts (e.g., `<= 1 day: 30%`, `<= 2 days: 20%`, `<= 3 days: 10%`) — transparent deterministic rules, not black-box AI claims.
- **Server-Side Financial & Stock Integrity**: Prices, discounts, delivery fees, and atomic stock deductions are enforced exclusively on the backend.

---

## 4. Features

- **Role-Based Access Control (RBAC)**: `CUSTOMER`, `VENDOR` (requires Admin approval before selling), and `ADMIN`.
- **Smart Inventory Alerts**: Low-stock alerts, near-expiry recommendations, expired batch write-offs, inventory valuation, and stock adjustment audit trails.
- **Order Lifecycle & Idempotency**: `PENDING -> CONFIRMED -> PROCESSING -> READY_FOR_PICKUP -> SHIPPED -> DELIVERED`, plus `CANCELLED` / `REFUND_SIMULATED` with single-execution stock restoration (`stockRestored` guard) and duplicate submission prevention (`idempotencyKey`).
- **Interactive Analytics**: Recharts daily/weekly/monthly revenue trends, product-wise sales, and category stock distribution.
- **API Documentation**: Interactive Swagger / OpenAPI docs served at `/api/docs`.

---

## 5. Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, React Router v6, React Hook Form, Zod, Axios, Lucide React, Recharts |
| **Backend** | Node.js, Express.js, TypeScript, Mongoose, JWT, bcryptjs, Multer, Helmet, CORS, express-rate-limit, Swagger UI |
| **Database** | MongoDB / MongoDB Atlas |
| **Testing & QA** | Vitest, Supertest, React Testing Library, jsdom, mongodb-memory-server / local `mongod` |
| **Tooling & CI** | ESLint, Prettier, GitHub Actions, Vercel (`client/vercel.json`), Render (`render.yaml`) |

---

## 6. Architecture

```text
+-----------------------+        HTTPS / REST JSON        +--------------------------+
|   React + Vite SPA    |  <--------------------------->  |  Express + TypeScript    |
|  (Tailwind + Recharts)|     JWT Bearer / HttpOnly       |  Controllers & Services  |
+-----------------------+                                 +------------+-------------+
                                                                       |
                                                              Mongoose ODM
                                                                       |
                                                          +------------v-------------+
                                                          |     MongoDB / Atlas      |
                                                          |  (13+ Schemas & Indexes) |
                                                          +--------------------------+
```

---

## 7. Folder Structure

```text
Digital-Fruit-Vendor--main/
├── client/                     # React + TypeScript + Tailwind Frontend
│   ├── public/assets/          # Preserved orchard photos, hero video, SVG fruit artwork
│   ├── src/
│   │   ├── __tests__/          # Frontend Vitest + React Testing Library suites
│   │   ├── components/         # Reusable UI (Navbar, Footer, ProductCard, ConfirmDialog, etc.)
│   │   ├── context/            # AuthContext, CartContext, ToastContext
│   │   ├── layouts/            # PublicLayout, DashboardLayout
│   │   ├── pages/              # Landing, Shop, ProductDetail, About, Cart, Checkout, Dashboards
│   │   ├── services/           # Axios client & API error helper
│   │   └── types/              # Shared TypeScript interfaces
│   └── vercel.json             # SPA rewrite configuration for Vercel
├── server/                     # Node.js + Express + TypeScript Backend
│   ├── src/
│   │   ├── config/             # Environment, MongoDB connection, OpenAPI spec
│   │   ├── controllers/        # Route request handlers
│   │   ├── middleware/         # Auth, RBAC, Multer uploads, Zod validation, error handling
│   │   ├── models/             # 14 Mongoose schemas (User, VendorProfile, Product, etc.)
│   │   ├── routes/             # Express REST routers
│   │   ├── services/           # Inventory, Order, Analytics, Audit services
│   │   ├── utils/              # Seed script, error classes, asyncHandler
│   │   ├── validators/         # Zod request schemas
│   │   ├── app.ts              # Express app factory
│   │   └── server.ts           # HTTP server bootstrap
│   └── tests/                  # Supertest + Vitest backend integration tests
├── tests/                      # Test documentation
├── legacy-static/              # Preserved original static HTML/CSS/media site
├── .github/workflows/ci.yml    # GitHub Actions CI pipeline
├── render.yaml                 # Render backend deployment blueprint
├── .env.example                # Root environment variable template
└── package.json                # Monorepo orchestration scripts
```

---

## 8. Database Design

Implemented Mongoose schemas in `server/src/models/`:

1. `User` — Unique email index, bcrypt `passwordHash` (`select: false`), `role`, `status`
2. `VendorProfile` — Business metadata, `approvalStatus`, configurable alert & discount rules
3. `Product` — Vendor-scoped produce listings, text & compound category/availability indexes
4. `InventoryBatch` — Procurement & expiry dates, cost/selling prices, remaining quantity, batch status
5. `Cart` — Persistent per-customer shopping cart
6. `Order` — Server-calculated totals, embedded `OrderItem`s, `statusHistory`, `idempotencyKey`
7. `OrderItem` — Embedded item snapshot schema (`OrderItem.ts`)
8. `Payment` — COD / `SIMULATED_ONLINE` demo payment & simulated refund records
9. `Notification` — In-app alerts for orders, approvals, and low-stock/expiry warnings
10. `StockAdjustment` — Immutable audit log of restocks, sales, wastage, and order restorations
11. `AuditLog` — Platform security & administrative action audit trail
12. `Address` — Customer saved delivery addresses
13. `Wishlist` — Saved favorite products per customer
14. `Complaint` — Customer order/service issues reviewed by admins

---

## 9. API Endpoints

Full interactive documentation is available at `GET /api/docs` (Swagger UI) and `GET /api/docs.json`.

- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- **Products**: `GET /api/products`, `GET /api/products/:id`, `GET /api/products/vendor/mine`, `POST /api/products`, `PUT /api/products/:id`, `DELETE /api/products/:id`, `POST /api/products/upload-image`
- **Inventory**: `GET /api/inventory`, `POST /api/inventory/batches`, `PUT /api/inventory/batches/:id`, `GET /api/inventory/alerts`, `POST /api/inventory/wastage`, `POST /api/inventory/apply-discount`
- **Cart**: `GET /api/cart`, `POST /api/cart/items`, `PUT /api/cart/items/:productId`, `DELETE /api/cart/items/:productId`
- **Orders**: `POST /api/orders`, `GET /api/orders`, `GET /api/orders/:id`, `PATCH /api/orders/:id/status`, `POST /api/orders/:id/cancel`
- **Admin**: `GET /api/admin/dashboard`, `GET /api/admin/users`, `PATCH /api/admin/users/:id/status`, `GET /api/admin/vendors`, `PATCH /api/admin/vendors/:id/approval`, `GET /api/admin/orders`, `GET /api/admin/products`, `GET /api/admin/complaints`, `PATCH /api/admin/complaints/:id`, `GET /api/admin/audit-logs`
- **Analytics**: `GET /api/analytics/vendor`, `GET /api/analytics/admin`
- **Profile & User**: `GET /api/users/profile`, `PUT /api/users/profile`, `POST /api/users/addresses`, `DELETE /api/users/addresses/:id`, `GET /api/users/wishlist`, `POST /api/users/wishlist/:productId`, `GET /api/users/notifications`, `PATCH /api/users/notifications/:id/read`, `GET /api/users/complaints`, `POST /api/users/complaints`

---

## 10. Local Setup

### Prerequisites
- Node.js 20+ (tested on v22.21.1)
- MongoDB Community Server or MongoDB Atlas URI

### Installation & Run

```bash
# 1. Install root, server, and client dependencies
npm install
npm --prefix server install
npm --prefix client install

# 2. Configure environment files
cp server/.env.example server/.env
cp client/.env.example client/.env

# 3. Seed sample data (requires running MongoDB instance)
npm run seed

# 4. Start backend (port 5000) and frontend (port 5173) concurrently
npm run dev
```

---

## 11. Environment Variables

See `.env.example`, `server/.env.example`, and `client/.env.example`:

- `PORT` — Backend server port (default `5000`)
- `NODE_ENV` — `development` | `production` | `test`
- `MONGODB_URI` — MongoDB connection string
- `JWT_SECRET` — Secret key for signing JWT tokens (use a 64+ character random string in production)
- `JWT_EXPIRES_IN` — Token lifetime (e.g. `7d`)
- `CLIENT_URL` — Allowed CORS origin(s), e.g. `http://localhost:5173`
- `MAX_UPLOAD_SIZE_MB` — Maximum product image upload size (default `5`)
- `VITE_API_URL` — Frontend API base URL (e.g. `http://localhost:5000/api`)

---

## 12. Test Commands

```bash
# Run all backend & frontend automated tests
npm test

# Run individually
npm run test:server
npm run test:client

# Lint & Build
npm run lint
npm run build
```

---

## 13. Demo Credentials

After running `npm run seed`, sign in with any of these seeded accounts (password for all demo accounts: `FreshFlow@123`):

| Role | Email | Notes |
| --- | --- | --- |
| **Customer** | `customer@freshflow.demo` | Has sample orders, saved address, and wishlist |
| **Approved Vendor** | `vendor@freshflow.demo` | FreshFruits Family Orchard (Mojala Srinivasrao) |
| **Approved Vendor 2** | `kavitha.orchards@freshflow.demo` | Deccan Harvest Co. |
| **Pending Vendor** | `pending.vendor@freshflow.demo` | Malabar Tropical Groves (awaiting admin approval) |
| **Administrator** | `admin@freshflow.demo` | Full platform governance console |

---

## 14. UI & Verification Preview

- Public Landing, Marketplace Shop, Product Detail, Cart, and Checkout views use the FreshFlow Warm Ivory (`#FAFAF5`), Deep Emerald (`#087F5B`), Forest Green (`#14532D`), and Soft Lime (`#D9F99D`) design system.
- Legacy static HTML/CSS files are preserved in `legacy-static/` for historical comparison.

---

## 15. Deployment Instructions

1. **Database (MongoDB Atlas)**:
   - Create a free M0 cluster on MongoDB Atlas, create a database user, allow network access, and copy the SRV connection string.
2. **Backend (Render)**:
   - Connect your GitHub repository to Render using `render.yaml` (`rootDir: server`, `buildCommand: npm install && npm run build`, `startCommand: npm run start`).
   - Set `MONGODB_URI`, `JWT_SECRET`, and `CLIENT_URL` (your Vercel frontend URL).
3. **Frontend (Vercel)**:
   - Import the repository in Vercel with **Root Directory** set to `client`.
   - Set `VITE_API_URL` to `https://<your-render-service>.onrender.com/api`.
   - `client/vercel.json` handles client-side React Router rewrites.

---

## 16. Future Enhancements

- Multi-language localization (Telugu, Hindi, English) for regional orchard vendors.
- Real payment gateway webhook integration (Razorpay / Stripe) replacing simulated online checkout.
- Automated daily digest emails or SMS alerts for near-expiry inventory batches.
- Barcode / QR batch label printing for warehouse crates.
