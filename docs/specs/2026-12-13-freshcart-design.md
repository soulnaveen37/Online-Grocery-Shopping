# FreshCart — Online Grocery Store (rebuild) — Design Spec

Date: 2026-12-13
Replaces: D:\OnlineShoppingProject (JSP + JDBC). The old folder is not modified.

## Goal
A production-quality online grocery store for Naveen's portfolio: a single Spring Boot backend, a polished Next.js frontend, real authentication, MySQL, and Docker. It must be safe to publish on GitHub, with no secrets in code.

## Architecture
- **Modular monolith**: one Spring Boot app with feature packages `auth`, `user`, `catalog`, `cart`, `order`, `message`, `admin`, `common`.
- **Frontend**: a separate Next.js app. Browser calls go to `/api/*`, which Next.js rewrites to the backend. Same origin means no CORS problems and the auth cookie just works.
- **Database**: MySQL 8.4 with schema managed by Flyway migrations and seed data (categories plus about 36 products with images).
- **Docker**: `docker-compose.yml` runs `mysql`, `backend` and `frontend`. Config comes from `.env`, with `.env.example` committed.

```
D:\FreshCart
├─ backend/        Spring Boot 4.2, Java 21, Maven wrapper
├─ frontend/       Next.js 16, TypeScript, Tailwind 4, shadcn/ui, Motion, TanStack Query, Redux Toolkit
├─ docker-compose.yml
├─ .env.example
└─ README.md
```

## Backend
- Spring Web, Spring Data JPA (Hibernate), Validation, Spring Security, **OAuth2 Client**, **OAuth2 Resource Server (JWT)**, Flyway, MySQL driver, records for DTOs.
- **Auth (JWT + OAuth2)**:
  - Email and password register and login; passwords hashed with BCrypt.
  - **OAuth2 social login (Google, GitHub)** via Spring Security OAuth2 Client:
    - The first login creates the account and links the provider; an existing email is matched and linked.
    - A provider only appears in the UI when its client ID and secret are set in `.env`.
  - On either login the backend issues a signed **JWT** with HS256, encoded by Spring's `NimbusJwtEncoder` and holding sub, email and roles, valid for 1 hour.
    - It's stored in an `HttpOnly`, `SameSite=Lax`, `Secure`-in-prod cookie.
    - Requests are authenticated by Spring's **OAuth2 Resource Server** JWT decoder, which reads the token from that cookie.
    - Endpoints: `GET /api/auth/me`, `POST /api/auth/logout`, and `GET /api/auth/providers` (lists the enabled OAuth2 providers).
  - Roles USER and ADMIN with method-level `@PreAuthorize`. The first admin is seeded from env vars `ADMIN_EMAIL` and `ADMIN_PASSWORD`, never hard-coded.
  - **Security hardening**:
    - CSRF protection on cookie-authenticated writes: a double-submit `XSRF-TOKEN` cookie plus a header.
    - Login rate limiting: 5 attempts a minute per IP and email.
    - Validation on every input; parameterised JPA queries, so no SQL injection.
    - Secure headers: CSP, frame-deny, nosniff.
    - No secrets in the repo; all of them come from `.env`.
- **Endpoints**, prefix `/api`:
  - `auth`: register, login, logout, me
  - `products`: list (search, category, sort, pagination), detail; `categories`: list
  - `cart`: get, add item, update quantity, remove item, clear
  - `orders`:
    - Checkout: address plus payment method (COD, or simulated UPI or card).
    - The user's order list and detail (invoice).
    - Cancel, allowed only while the order status is PLACED.
  - `users/me`: update profile and address, change password
  - `messages`: contact form
  - `admin`:
    - Dashboard stats.
    - Products: CRUD and toggle active.
    - Orders: list and change status (PLACED → PACKED → DELIVERED, or CANCELLED).
    - Messages: list and mark read.
- **Data model**: `users`, `addresses`, `categories`, `products` (DECIMAL price, stock, image_url, active), `cart_items`, `orders`, `order_items` (holds a snapshot of price and name), `messages`. Every table gets a foreign key and an auto-increment ID.
- Consistent JSON errors (`@RestControllerAdvice`, Problem Details). Stock is checked at checkout.
- **Tests**: JUnit 5 + MockMvc against H2 in MySQL mode. They cover auth, cart, the checkout stock rule, the order-cancel rule and admin access rules.

## Frontend ("perfect UI")
- Clean, premium grocery look built on **shadcn/ui** (Radix primitives, Tailwind 4): light theme with a warm **orange accent** (primary ≈ `#f97316`, with deep-orange hover and soft peach surfaces), rounded cards, big product imagery, skeleton loaders, toasts, empty states, fully responsive, accessible.
- **Animation with Motion** (`motion/react`, no GSAP):
  - **Home hero:** headline words rise in with a stagger, produce images float and drift with parallax, and the call-to-action buttons pop in.
  - **Categories:** a staggered grid entrance, an icon wiggle and lift on hover, and an animated indicator under the active filter (layout animation).
  - **Product cards:** they fade up as they scroll into view; on hover the card lifts and the image zooms.
  - **Add to cart:**
    - A thumbnail "flies" to the cart icon.
    - The cart count bumps with a spring.
    - The quantity stepper number flips.
  - **Cart drawer:** slides in from the right. Rows animate when added or removed, and the subtotal counts up and down.
  - **Checkout:** a progress bar between the address, payment and review steps, the selected payment card scales up, and the order-success screen shows a confetti burst and a checkmark drawing itself.
  - **Orders:** the order status timeline animates step by step; accordion rows expand smoothly.
  - **Admin:** stat cards count up, a simple chart draws in, and table rows enter with a stagger.
  - **Everywhere:** route transitions fade and slide, skeleton shimmers show while loading, and toasts come from sonner.
  - Everything respects `prefers-reduced-motion` through Motion's `MotionConfig reducedMotion="user"`.
- **Pages**:
  - Shop: home (hero, categories, featured), shop (search, filter by category, sort, pagination), product detail, cart drawer and cart page.
  - Account: checkout (address and payment), order success, my orders, order detail/invoice (printable), profile (details, address, password).
  - Other: login, register, contact.
  - Admin (role-guarded): dashboard, products CRUD, orders, messages.
- **UI kit**: shadcn/ui components (Button, Card, Input, Form, Select, Dialog, Sheet, DropdownMenu, Tabs, Badge, Table, Skeleton, Avatar, Separator, RadioGroup, Accordion, Sonner); icons from lucide-react.
- **State**: TanStack Query for all server data, with an optimistic cart. Redux Toolkit for UI and session state (auth user, cart drawer open). Forms use React Hook Form + Zod.
- **Tests**: Vitest for Redux slices and utilities.

## Payments
Simulated only (COD / UPI / card form, with no real payment gateway). The UI labels it "demo payment".

## Out of scope
Real payment gateway, GSAP, email sending, image upload storage (admin enters an image URL), microservices.

## Verification
- `./mvnw test` passes and `npm run build`, `npm run lint` and `npm test` pass.
- `docker compose up` starts all 3 services when Docker Desktop is running.
- Manual browser walkthrough: register → browse → cart → checkout → order → admin changes the status.
