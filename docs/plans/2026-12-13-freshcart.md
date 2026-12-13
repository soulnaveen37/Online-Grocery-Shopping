# FreshCart Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A rebuilt online grocery store with one Spring Boot backend (JWT + OAuth2 auth), a responsive shadcn/Motion Next.js frontend, MySQL and Docker.

**Architecture:** Spring Boot modular monolith exposing a JSON REST API under `/api`. Next.js frontend proxies `/api/*`, `/oauth2/*` and `/login/oauth2/*` to the backend through `rewrites`, so the browser only ever talks to one origin. Auth state lives in an HttpOnly JWT cookie. MySQL schema is owned by Flyway.

**Tech Stack:**
- Backend: Java 21, Spring Boot 4.2 (Web, Data JPA, Validation, Security, OAuth2 Client, OAuth2 Resource Server), Flyway, MySQL 8.4, H2 for tests, Maven wrapper.
- Frontend: Next.js 16, React 19, TypeScript, Tailwind 4, shadcn/ui, motion 15, TanStack Query 5, Redux Toolkit 2, React Hook Form + Zod 4, sonner, lucide-react, Vitest.
- Infrastructure: Docker Compose.

**Spec:** `docs/specs/2026-12-13-freshcart-design.md`

## Global Constraints
- Root: `D:\FreshCart`. Never modify `D:\OnlineShoppingProject`.
- No secrets in the repo. Everything comes from env vars, documented in `.env.example`.
- Accent colour: orange `#f97316` (shadcn `--primary`), hover `#ea580c`, soft surface `#fff7ed`.
- Animations use `motion/react` only, with no GSAP, all wrapped in `<MotionConfig reducedMotion="user">`.
- Fully responsive from 360px upward. Mobile gets a bottom-sheet cart, a hamburger menu and touch-sized targets (≥ 44px).
- OAuth2 providers are optional. The backend only registers Google or GitHub when their client ID and secret env vars are set, and the frontend shows buttons from `GET /api/auth/providers`.
- Money: `BigDecimal` in Java and a JSON number with 2 decimals; currency INR (₹).

## Review Focus
1. **Anonymous user hits a protected route.** Expected: the API returns 401 JSON and the frontend redirects to `/login?next=…`, never a blank page.
2. **Two users race for the last item in stock.** Expected: the second checkout gets 409 with the message "Only N left", and stock never goes negative (pessimistic lock or conditional update).
3. **USER calls `/api/admin/**`.** Expected: 403; admin pages in the UI are hidden and guarded.
4. **No OAuth2 env vars set.** Expected: the app boots, `/api/auth/providers` returns `[]`, and no social buttons appear.
5. **Mobile at 360px.** Expected: no horizontal scroll, the cart opens as a bottom sheet, and every form is usable.

---

## API Contract (binding for both backend and frontend)

Every response is JSON. Errors use RFC 7807 Problem Details: `{ "type", "title", "status", "detail", "errors"?: { field: message } }`.

**Auth cookie:** `FC_TOKEN`: HttpOnly, SameSite=Lax, Path=/, Secure when `APP_COOKIE_SECURE=true`, max-age 3600.

**CSRF:** Spring's `CookieCsrfTokenRepository.withHttpOnlyFalse()` sets cookie `XSRF-TOKEN`. The frontend sends header `X-XSRF-TOKEN` on POST, PUT, PATCH and DELETE. `GET /api/auth/csrf` returns `{ "token": "…" }` and makes sure the cookie is set. CSRF is exempt for `/api/auth/login` and `/api/auth/register`, which are rate-limited instead.

### Types
```ts
type User = { id: number; name: string; email: string; phone: string | null; role: "USER" | "ADMIN"; avatarUrl: string | null; provider: "LOCAL" | "GOOGLE" | "GITHUB" };
type Address = { line1: string; line2: string | null; city: string; state: string; pincode: string; country: string };
type Category = { id: number; name: string; slug: string; icon: string /* lucide icon name */; productCount: number };
type Product = { id: number; name: string; slug: string; description: string; price: number; mrp: number; unit: string /* "1 kg", "500 g", "1 L" */; stock: number; imageUrl: string; category: { id: number; name: string; slug: string }; active: boolean; featured: boolean };
type Page<T> = { content: T[]; page: number; size: number; totalElements: number; totalPages: number };
type CartItem = { productId: number; name: string; slug: string; imageUrl: string; unit: string; price: number; quantity: number; lineTotal: number; stock: number };
type Cart = { items: CartItem[]; itemCount: number; subtotal: number; deliveryFee: number; total: number }; // deliveryFee = 0 if subtotal >= 499 else 40
type OrderStatus = "PLACED" | "PACKED" | "OUT_FOR_DELIVERY" | "DELIVERED" | "CANCELLED";
type PaymentMethod = "COD" | "UPI" | "CARD";
type OrderItem = { productId: number; name: string; imageUrl: string; unit: string; price: number; quantity: number; lineTotal: number };
type Order = { id: number; orderNumber: string /* FC-2026-000123 */; status: OrderStatus; paymentMethod: PaymentMethod; paymentRef: string | null; items: OrderItem[]; subtotal: number; deliveryFee: number; total: number; address: Address; phone: string; createdAt: string /* ISO */; updatedAt: string; statusHistory: { status: OrderStatus; at: string }[] };
type OrderSummary = { id: number; orderNumber: string; status: OrderStatus; total: number; itemCount: number; createdAt: string; previewImages: string[] };
type Message = { id: number; name: string; email: string; subject: string; body: string; read: boolean; createdAt: string };
type AdminStats = { revenue: number; orders: number; customers: number; products: number; lowStock: number; ordersByStatus: Record<OrderStatus, number>; revenueLast7Days: { date: string; revenue: number }[]; recentOrders: OrderSummary[] };
```

### Endpoints
| Method | Path | Auth | Body → Response |
|---|---|---|---|
| GET | /api/auth/csrf | public | → `{token}` |
| GET | /api/auth/providers | public | → `("google"\|"github")[]` |
| POST | /api/auth/register | public | `{name,email,password(min 8, a letter and a digit),phone?}` → 201 `User` + cookie; 409 if the email exists |
| POST | /api/auth/login | public, rate-limited 5/min | `{email,password}` → `User` + cookie; 401 on bad credentials; 429 when rate-limited |
| POST | /api/auth/logout | any | → 204, clears cookie |
| GET | /api/auth/me | user | → `User`; 401 if not logged in |
| GET | /oauth2/authorization/{google\|github} | public | Spring redirect. On success: set cookie, redirect to `${APP_FRONTEND_URL}/auth/callback`. On failure: redirect to `${APP_FRONTEND_URL}/login?error=oauth` |
| GET | /api/categories | public | → `Category[]` |
| GET | /api/products | public | query `q, category(slug), sort(relevance\|price_asc\|price_desc\|newest), page(0-based), size(default 12, max 48), featured(bool)` → `Page<Product>` (active only) |
| GET | /api/products/{slug} | public | → `Product` (+ `related: Product[]` of 4) ; 404 |
| GET | /api/cart | user | → `Cart` |
| POST | /api/cart/items | user | `{productId, quantity}` (adds to the existing quantity) → `Cart`; 409 if quantity > stock |
| PATCH | /api/cart/items/{productId} | user | `{quantity}` (0 removes) → `Cart` |
| DELETE | /api/cart/items/{productId} | user | → `Cart` |
| DELETE | /api/cart | user | → `Cart` (empty) |
| GET | /api/users/me/address | user | → `Address \| null` |
| PUT | /api/users/me | user | `{name, phone}` → `User` |
| PUT | /api/users/me/address | user | `Address` → `Address` |
| PUT | /api/users/me/password | user (LOCAL only) | `{currentPassword,newPassword}` → 204; 400 if current is wrong |
| POST | /api/orders | user | `{address: Address, phone, paymentMethod, upiId?, card?: {number,name,expiry,cvv}}` → 201 `Order`. Validates stock with a lock, decrements stock, clears the cart. `paymentRef` is a simulated `PAY-xxxx`; card details are never stored (only the last 4 digits go into the paymentRef text). 400 on empty cart; 409 on a stock conflict |
| GET | /api/orders | user | query `page,size` → `Page<OrderSummary>` (own orders, newest first) |
| GET | /api/orders/{id} | user (owner) or admin | → `Order`; 404 when not the owner |
| POST | /api/orders/{id}/cancel | owner | → `Order`; 409 unless the status is PLACED; restores stock |
| POST | /api/messages | public | `{name,email,subject,body}` → 201 |
| GET | /api/admin/stats | admin | → `AdminStats` |
| GET | /api/admin/products | admin | query `q,category,page,size` → `Page<Product>` (includes inactive) |
| POST | /api/admin/products | admin | `{name,description,price,mrp,unit,stock,imageUrl,categoryId,active,featured}` → 201 `Product` (slug generated, unique) |
| PUT | /api/admin/products/{id} | admin | same body → `Product` |
| DELETE | /api/admin/products/{id} | admin | → 204 (soft: active=false) |
| GET | /api/admin/orders | admin | query `status?,q?,page,size` → `Page<OrderSummary & {customerName, customerEmail}>` |
| PATCH | /api/admin/orders/{id}/status | admin | `{status}` → `Order`. Allowed transitions: PLACED→PACKED→OUT_FOR_DELIVERY→DELIVERED, and PLACED/PACKED→CANCELLED (restores stock); anything else → 409 |
| GET | /api/admin/messages | admin | query `page,size` → `Page<Message>` |
| PATCH | /api/admin/messages/{id}/read | admin | → `Message` |

---

### Task 1: Backend (one subagent, TDD per feature)

**Files:** `backend/` (Maven wrapper, `pom.xml`, `src/main/java/com/freshcart/{auth,user,catalog,cart,order,message,admin,common,config}`, `src/main/resources/{application.yml,application-docker.yml,db/migration/V1__schema.sql,V2__seed.sql}`, `src/test/...`, `Dockerfile`)

- [ ] Generate the project from start.spring.io (Boot 4.2.0, Java 21, Maven) with web, data-jpa, validation, security, oauth2-client, oauth2-resource-server, flyway, mysql, h2 (test). Add `flyway-mysql`.
- [ ] `V1__schema.sql`: `users`, `user_addresses`, `categories`, `products` (DECIMAL(10,2) price and mrp, stock INT, version), `cart_items` (unique user+product), `orders`, `order_items`, `order_status_history`, `messages`. Foreign keys and indexes on slug, category and user.
- [ ] `V2__seed.sql`: 8 categories (Fruits, Vegetables, Dairy & Eggs, Bakery, Beverages, Snacks, Staples, Household) and ≥ 36 products in Indian grocery context with INR prices. `imageUrl` values are Unsplash `https://images.unsplash.com/photo-…?w=600&q=80` URLs, **each verified with `curl -I` to return 200**. About 8 are featured.
- [ ] `AdminSeeder` (ApplicationRunner): creates or updates the ADMIN from `ADMIN_EMAIL` and `ADMIN_PASSWORD` when both are set.
- [ ] Security config:
  - Resource server with a `BearerTokenResolver` that reads the `FC_TOKEN` cookie.
  - HS256 `NimbusJwtEncoder` and `NimbusJwtDecoder` built from `APP_JWT_SECRET` (at least 32 bytes).
  - Roles from the `roles` claim.
  - CSRF cookie repository as in the contract.
  - JSON 401 and 403 entry points.
  - OAuth2 login with a success handler that upserts the user and sets the cookie.
  - OAuth2 client registrations are built conditionally from env vars, so the app runs with none. If none are set, there's no oauth2Login.
  - Security headers.
- [ ] Rate limiter for login: an in-memory sliding window keyed by IP and email, 5 per minute, returning 429.
- [ ] Services and controllers exactly per the contract, plus a `GlobalExceptionHandler` that returns ProblemDetail.
- [ ] Checkout: `@Transactional`, `SELECT … FOR UPDATE` on product rows (`@Lock(PESSIMISTIC_WRITE)`), then a stock check, decrement, order creation and cart clear.
- [ ] Tests (MockMvc, H2 in MySQL mode, profile `test`), written before the implementation and watched failing:
  - register/login/me/logout, plus 401 when anonymous
  - 409 on a duplicate email; 429 after 5 failed logins
  - adding more than stock returns 409; checkout decrements stock and clears the cart; checkout returns 409 when stock is short
  - cancel is allowed only when PLACED and restores stock
  - USER gets 403 on `/api/admin/**`; ADMIN can create a product and change an order's status; an invalid transition returns 409
  - `/api/auth/providers` returns `[]` with no env vars
- [ ] `Dockerfile`: multi-stage, a Maven build on `eclipse-temurin:21-jdk` and the runtime on `eclipse-temurin:21-jre`, running as a non-root user.
- [ ] `./mvnw -q test` all green; run it locally against the Docker MySQL if available, otherwise skip with a note.

### Task 2: Frontend foundation (inline)
**Files:** `frontend/` (Next 16 scaffold, `next.config.ts` rewrites using `BACKEND_URL`, shadcn init, theme tokens, providers, `lib/api.ts`, `lib/csrf.ts`, store slices, query hooks)
- [ ] Scaffold, add shadcn (new-york style) with orange tokens, and install motion, tanstack query, redux toolkit, react-hook-form, zod, sonner and lucide.
- [ ] `lib/api.ts`: fetch wrapper with `credentials:"include"`, adds `X-XSRF-TOKEN` on mutating requests, parses ProblemDetail into `ApiError {status, title, detail, fieldErrors}`.
- [ ] Redux: `uiSlice` (cartOpen, mobileNavOpen) and `authSlice` (user | null, status), with Vitest tests for the reducers.
- [ ] Query hooks: `useMe, useProducts, useProduct, useCategories, useCart` with optimistic `useAddToCart/useUpdateCartItem/useRemoveCartItem`, plus `useOrders, useOrder, useCheckout` and the admin hooks.
- [ ] `lib/format.ts` (`formatINR`, `discountPercent`), with Vitest tests.

### Task 3: Frontend shop UI (inline)
- [ ] Layout: sticky header (logo, search, categories, account menu, cart button with a spring count bump), mobile hamburger sheet and bottom nav, footer.
- [ ] Home: animated hero, category grid, featured products, offer banner, "why us" section.
- [ ] Shop: search and filters (category chips with a layoutId indicator; sort select), responsive product grid, skeletons, pagination, empty state.
- [ ] Product detail: gallery image, price/MRP/discount, quantity stepper, add to cart with a fly-to-cart animation, related products.
- [ ] Cart: shadcn Sheet (right on desktop, bottom on mobile) with AnimatePresence rows and an animated subtotal; full cart page.

### Task 4: Frontend account and checkout (inline)
- [ ] Login and register (RHF + Zod), OAuth buttons from providers, `/auth/callback` page that refetches `me` and redirects to `next`.
- [ ] Route guard: `RequireAuth` / `RequireAdmin` client components, redirecting to `/login?next=`.
- [ ] Checkout in 3 steps (address → payment → review) with an animated progress bar, a payment RadioGroup with demo UPI and card forms, and a success page with confetti and a checkmark.
- [ ] Orders list, order detail with animated status timeline and printable invoice, cancel button.
- [ ] Profile tabs: details, address, password (hidden for OAuth users).
- [ ] Contact page.

### Task 5: Frontend admin (inline)
- [ ] Admin layout with a sidebar (a sheet on mobile).
- [ ] Dashboard: count-up stat cards, a 7-day revenue bar chart drawn with SVG and Motion, and recent orders.
- [ ] Products table with search, a create/edit dialog form and an active toggle.
- [ ] Orders table with a status filter and a status-change dropdown that only offers allowed transitions.
- [ ] Messages list with mark-as-read.

### Task 6: Docker and docs
- [ ] `frontend/Dockerfile` (Next standalone output, non-root).
- [ ] `docker-compose.yml`: mysql (healthcheck), backend (depends on a healthy mysql), frontend (with `BACKEND_URL=http://backend:8080`).
- [ ] `.env.example` covering every variable.
- [ ] Root `README.md`: features, architecture diagram, local run (with and without Docker), env vars, step-by-step Google and GitHub OAuth app setup with redirect URIs `http://localhost:3000/login/oauth2/code/{google,github}`, and screenshots placeholder list.
- [ ] `.gitignore` (`.env`, `node_modules`, `target`, `.next`).
- [ ] `git init` and commits.

### Task 7: Verification
- [ ] `./mvnw test`, then `npm run lint && npm test && npm run build`.
- [ ] Run the backend locally against MySQL80 (database `freshcart`, user from env) **or** Docker if the daemon is up; run the frontend dev server.
- [ ] Browser walkthrough at 1440px and 375px: register → shop → add to cart → checkout → order detail → admin changes status → user sees the new status. Also check: no horizontal overflow, and reduced motion respected.
- [ ] Final review by a fresh reviewer.
