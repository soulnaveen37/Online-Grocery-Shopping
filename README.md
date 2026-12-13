# FreshCart 🛒

A full-stack online grocery store: a **Spring Boot** REST API with **JWT + OAuth2** security, a responsive **Next.js** storefront built with **shadcn/ui** and **Motion** animations, **MySQL**, and **Docker Compose**.

> **FreshCart is a complete rewrite** of my original JSP + JDBC grocery store (kept on the `master` branch for reference), with a modern, secure, tested architecture.

![Java](https://img.shields.io/badge/Java-21-orange) ![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.2-6db33f) ![Next.js](https://img.shields.io/badge/Next.js-16-black) ![MySQL](https://img.shields.io/badge/MySQL-8.4-4479a1) ![Docker](https://img.shields.io/badge/Docker-Compose-2496ed) ![Tests](https://img.shields.io/badge/tests-72%20passing-brightgreen)

## Screenshots

| Storefront | Cart drawer |
|---|---|
| ![Home page](docs/screenshots/home.png) | ![Cart drawer](docs/screenshots/cart-drawer.png) |
| **Checkout (3 steps)** | **Admin dashboard** |
| ![Checkout](docs/screenshots/checkout.png) | ![Admin dashboard](docs/screenshots/admin-dashboard.png) |

**On phones:** bottom tab bar, bottom-sheet cart, 2-column grid.

| Home | Shop | Cart | Order |
|---|---|---|---|
| ![Mobile home](docs/screenshots/mobile-home.png) | ![Mobile shop](docs/screenshots/mobile-shop.png) | ![Mobile cart](docs/screenshots/mobile-cart.png) | ![Mobile order](docs/screenshots/mobile-order.png) |

## What changed from the JSP version

| | Original (`master`) | FreshCart (this branch) |
|---|---|---|
| Backend | JSP pages with SQL inside them, JDBC | Spring Boot REST API, Spring Data JPA, Flyway migrations |
| Frontend | JSP + plain CSS | Next.js 16, Tailwind, shadcn/ui, Motion, TanStack Query, Redux Toolkit |
| Auth | Plain-text passwords, hard-coded admin | BCrypt, JWT in an HttpOnly cookie, Google/GitHub OAuth2, roles managed in the app |
| Security | SQL built by string concatenation, credentials in source | Parameterised queries, CSRF protection, rate limiting, secrets in `.env`, token revocation |
| Data model | One `cart` table used as both cart and orders | Separate cart, orders, order items and status history; foreign keys and DECIMAL money |
| Ops | Eclipse + local Tomcat | Docker Compose (MySQL + API + web), healthchecks |
| Tests | None | 55 backend (MockMvc, including a concurrent-checkout race) and 17 frontend |

## Features

**Customers**
- Browse by category, search, sort and paginate products.
- The cart is saved to the account. Updates are optimistic, and items fly into the cart icon.
- Checkout in 3 steps (address → payment → review), with demo Cash on Delivery, UPI and Card payments.
- Order history, a live status timeline, a printable invoice, and self-service cancel while the order is still Placed.
- Profile, saved address and password change.
- Sign in with email/password, **Google** or **GitHub**.
- Contact form.

**Admins**
- Dashboard: revenue, orders, customers, low-stock alert, a 7-day revenue chart, and orders by status.
- Product CRUD with a hide/show toggle and a featured flag.
- Order management with enforced status transitions: Placed → Packed → Out for delivery → Delivered, or Cancelled, which restores stock.
- Inbox for customer messages.
- **Customers & admins**: search everyone who has an account, promote a customer to admin, remove admin rights, or create a new admin account with a starting password.

### Who can do what

| Role | Can do |
|---|---|
| **Customer** (everyone who signs up) | Shop, cart, checkout, own orders, profile |
| **Admin** | Everything above, plus `/admin`: products, all orders, messages, customers and admins |

- The first admin comes from `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `.env`. After that, admins manage admins from **Admin → Customers & admins**.
- Role changes take effect on the user's very next request, because roles are read from the database and not from the token.
- An admin can't change their own role, and the last admin can't be demoted.

## Tech stack

| Layer | Tech |
|---|---|
| Backend | Java 21, Spring Boot 4.2, Spring Web, Spring Data JPA (Hibernate), Bean Validation, **Spring Security** (OAuth2 Client + OAuth2 Resource Server / JWT), Flyway |
| Database | MySQL 8.4 (H2 for tests and a zero-setup local profile) |
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, **shadcn/ui** (Radix), **Motion**, TanStack Query, Redux Toolkit, React Hook Form + Zod, sonner |
| Infra | Docker, Docker Compose |

## Architecture

```
Browser ──► Next.js (3000) ──/api, /oauth2, /login/oauth2──► Spring Boot (8080) ──► MySQL
            storefront + admin         same-origin proxy           REST API + security
```

- **One Spring Boot app** (a modular monolith) with feature packages: `auth`, `user`, `catalog`, `cart`, `order`, `message`, `admin`.
- Next.js **rewrites** proxy API and OAuth traffic, so the browser only ever talks to one origin. The auth cookie is first-party and there's no CORS.
- **Auth flow:**
  - Email login or an OAuth2 provider → the backend issues a signed **JWT** (HS256) in an `HttpOnly` cookie.
  - Every request is verified by Spring's OAuth2 Resource Server.
  - Each token carries a per-user version. Changing a password, or a social login taking over an email that was never verified, revokes all older tokens.
  - Roles `USER` and `ADMIN` are looked up from the database on every request and enforced with `@PreAuthorize`.
- **Security:**
  - Passwords are hashed with BCrypt.
  - CSRF protection uses a double-submit cookie.
  - **Login throttling** (per minute): 5 failures per IP + email, 10 per account from any IP, 30 per IP, 300 globally.
  - Sign-up and the contact form are rate-limited.
  - Social sign-in only trusts provider-verified emails.
  - Every input is validated, and all queries are parameterised through JPA.
  - Secure headers on API and pages, including anti-clickjacking.
  - Open-redirect-safe `?next=` handling.
  - **Checkout:**
    - The user row is locked, so a double-submit can't create two orders.
    - Product rows are locked, so stock can't oversell.
    - The order is refused if prices changed after the customer reviewed the cart.
  - Admin product edits use optimistic locking, so a stale form can't overwrite live stock.
  - All secrets come from environment variables.
- **Behind a reverse proxy in production** (nginx, a load balancer): make the proxy *overwrite* `X-Forwarded-For` and `X-Forwarded-Host` so the per-IP limits see the real client IP. The per-account and global limits apply regardless.

## Configuration (`.env`)

All settings and secrets live in a `.env` file in the project root. It is git-ignored, so never commit it. Create it with this template and fill in the blanks:

```properties
# --- MySQL (Docker Compose uses these to create the database container) ---
MYSQL_DATABASE=freshcart
MYSQL_USER=freshcart
MYSQL_PASSWORD=
MYSQL_ROOT_PASSWORD=

# --- Local run without Docker (the backend reads this file automatically) ---
# The app creates the `freshcart` database on first start, so use an account that can create databases.
SPRING_DATASOURCE_URL=jdbc:mysql://localhost:3306/freshcart?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC&useUnicode=true&characterEncoding=utf8
SPRING_DATASOURCE_USERNAME=root
SPRING_DATASOURCE_PASSWORD=

# --- Security ---
# 32+ random characters, e.g.:  openssl rand -base64 48
APP_JWT_SECRET=
# true when served over HTTPS
APP_COOKIE_SECURE=false
APP_FRONTEND_URL=http://localhost:3000

# --- First admin account (created on startup) ---
ADMIN_EMAIL=admin@freshcart.local
ADMIN_PASSWORD=

# --- OAuth2 (optional; the sign-in buttons appear only when both values are set) ---
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=
```

## Run with Docker (recommended)

1. Install and start **Docker Desktop**.
2. Create `.env` from the template above. For Docker, fill in `MYSQL_PASSWORD`, `MYSQL_ROOT_PASSWORD`, `APP_JWT_SECRET` and `ADMIN_PASSWORD`; the `SPRING_DATASOURCE_*` lines are only used for a local run.
3. Start everything:
   ```bash
   docker compose up --build
   ```
4. Open **http://localhost:3000**. Sign in with the admin credentials from `.env` to reach `/admin`.

## Run locally without Docker

**Backend with your local MySQL** (needs JDK 21+ and a running MySQL 8):

1. Create `.env` from the [template above](#configuration-env). For a local run, fill in `SPRING_DATASOURCE_PASSWORD` (your MySQL root password), `APP_JWT_SECRET` and `ADMIN_PASSWORD`.
2. Run it. The backend reads `../.env` automatically:
   ```bash
   cd backend
   ./mvnw spring-boot:run
   ```
   On first start the app creates the `freshcart` database itself (`createDatabaseIfNotExist=true`). Flyway then creates the tables and loads 8 categories and 50 products, and your admin account is created.

> If `JAVA_HOME` points to an older JDK, point it at JDK 21+ for the command (e.g. `JAVA_HOME="C:/Program Files/Java/jdk-23" ./mvnw ...`).

**No MySQL at all?** Use the embedded H2 database instead: `./mvnw spring-boot:run -Dspring-boot.run.profiles=h2`.

**Frontend** (needs Node 22+):
```bash
cd frontend
npm install
npm run dev        # http://localhost:3000, proxies to http://localhost:8080
```

## Google & GitHub sign-in (optional)

The social buttons only appear once credentials are configured. Without them, email login works as normal.

**Google**
1. Go to [Google Cloud Console](https://console.cloud.google.com/) → APIs & Services → Credentials → **Create credentials → OAuth client ID** → *Web application*.
2. Authorized redirect URI: `http://localhost:3000/login/oauth2/code/google`.
3. Put the client ID and secret in `.env` as `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.

**GitHub**
1. Go to GitHub → Settings → Developer settings → **OAuth Apps → New OAuth App**.
2. Homepage URL: `http://localhost:3000`. Authorization callback URL: `http://localhost:3000/login/oauth2/code/github`.
3. Put the client ID and secret in `.env` as `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`.

Restart the backend. "Continue with Google / GitHub" now appears on the sign-in page.

> **Note:** email/password sign-ups aren't email-verified. If someone later signs in with Google or GitHub using the same address, the provider-verified owner takes over the account. The old password stops working and existing sessions are signed out. This protects against people pre-registering someone else's email. When you deploy, swap `localhost:3000` for your domain in both the provider settings and `APP_FRONTEND_URL`, and set `APP_COOKIE_SECURE=true`.

## Tests

```bash
cd backend  && ./mvnw test      # API + security + business rules (MockMvc, H2)
cd frontend && npm test         # Redux slices, formatting, redirect safety (Vitest)
cd frontend && npm run lint && npm run build
```

## Project structure

```
backend/    Spring Boot API: src/main/java/com/freshcart/{auth,user,catalog,cart,order,message,admin,common,config}
            Flyway migrations in src/main/resources/db/migration
frontend/   Next.js app: src/app (routes), src/components (ui = shadcn, motion, shop, cart, orders, admin),
            src/hooks/queries.ts (TanStack Query), src/store (Redux Toolkit), src/lib (API client, types)
docs/       Design spec and implementation plan
```

## Notes

- Payments are **simulated**. No real gateway is called, and card details are never stored.
- Product images come from Unsplash.
