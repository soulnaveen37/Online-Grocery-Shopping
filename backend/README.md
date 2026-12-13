# FreshCart backend

Spring Boot 4.2 (Java 21) REST API for the FreshCart grocery store. It provides:

- JWT auth held in an HttpOnly cookie, with optional Google and GitHub OAuth2 login.
- Catalogue, cart, checkout, orders, contact messages and an admin API.

Flyway owns the schema. It runs on MySQL 8.4, or on H2 (MySQL mode) for local work without a database server.

## Requirements

- JDK 21 or newer. The project targets release 21, so a newer JDK also builds it.
  - If `JAVA_HOME` points at an older JDK, the build fails with `release version 21 not supported`.
  - To fix it, point `JAVA_HOME` at a newer JDK for the command. For example, in Git Bash: `export JAVA_HOME="C:/Program Files/Java/jdk-23"`.
- Nothing else. The Maven wrapper (`./mvnw`) downloads Maven.

## Run locally with H2 (no MySQL needed)

```bash
cd backend
ADMIN_EMAIL=admin@freshcart.local ADMIN_PASSWORD='Admin@12345' \
  ./mvnw spring-boot:run -Dspring-boot.run.profiles=h2
```

The `ADMIN_*` variables are optional. When set, they create or update an admin account.

- **Data:** stored in `./data/freshcart.mv.db`. The folder is git-ignored, so delete it to start fresh.
- **Schema:** the Flyway migrations create the schema and seed 8 categories and 50 products.
- **API:** at `http://localhost:8080/api/...`.
- **JWT secret:** if `APP_JWT_SECRET` is not set, the h2 profile generates a random signing key at startup and logs a warning. Logins then don't survive a restart.

PowerShell equivalent:

```powershell
$env:ADMIN_EMAIL="admin@freshcart.local"; $env:ADMIN_PASSWORD="Admin@12345"
./mvnw spring-boot:run "-Dspring-boot.run.profiles=h2"
```

## Run with MySQL 8.4

Create a database and a user:

```sql
CREATE DATABASE freshcart CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER 'freshcart'@'%' IDENTIFIED BY 'choose-a-password';
GRANT ALL ON freshcart.* TO 'freshcart'@'%';
```

Then start the app with no profile (the default):

```bash
export SPRING_DATASOURCE_URL='jdbc:mysql://localhost:3306/freshcart?serverTimezone=UTC'
export SPRING_DATASOURCE_USERNAME=freshcart
export SPRING_DATASOURCE_PASSWORD='choose-a-password'
export APP_JWT_SECRET="$(openssl rand -base64 48)"   # required outside h2/test
./mvnw spring-boot:run
```

Outside the `h2`, `dev`, `test` and `local` profiles, the app refuses to start without `APP_JWT_SECRET`.

## Docker

```bash
docker build -t freshcart-backend .
docker run -p 8080:8080 --env-file ../.env freshcart-backend
```

The image is multi-stage:

- **Build stage:** Maven on `eclipse-temurin:21-jdk`.
- **Runtime stage:** `eclipse-temurin:21-jre`, running as a non-root user.

The image activates the `docker` profile, where the datasource defaults to `jdbc:mysql://mysql:3306/freshcart`.

## Environment variables

| Variable | Default | Notes |
|---|---|---|
| `SPRING_DATASOURCE_URL` | `jdbc:mysql://localhost:3306/freshcart...` (h2 profile: `jdbc:h2:file:./data/freshcart;MODE=MySQL...`) | |
| `SPRING_DATASOURCE_USERNAME` | `freshcart` (h2: `sa`) | |
| `SPRING_DATASOURCE_PASSWORD` | empty | |
| `APP_JWT_SECRET` | none | At least 32 bytes. Required except in the h2, dev, test and local profiles. |
| `APP_COOKIE_SECURE` | `false` | Set `true` behind HTTPS. Adds `Secure` to the `FC_TOKEN` and `XSRF-TOKEN` cookies. |
| `APP_FRONTEND_URL` | `http://localhost:3000` | Where OAuth2 login redirects to: `/auth/callback` on success, `/login?error=oauth` on failure. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | none | When both are set, the admin account is created or updated at startup. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | none | Google login is enabled only when both are set. |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | none | GitHub login is enabled only when both are set. |

With no OAuth variables set, the app boots without `oauth2Login`, and `GET /api/auth/providers` returns `[]`.

### OAuth2 redirect URIs

The redirect URI template is `{baseUrl}/login/oauth2/code/{registrationId}`. The frontend proxies `/oauth2/*` and `/login/oauth2/*` to the backend. Because `server.forward-headers-strategy=framework` is set, `baseUrl` resolves to the frontend origin.

Register these redirect URIs with the providers:

- `http://localhost:3000/login/oauth2/code/google`
- `http://localhost:3000/login/oauth2/code/github`

GitHub users with a private email are handled: the backend reads their primary verified address from `https://api.github.com/user/emails`, using the `user:email` scope.

## Security model

- **Auth cookie:** `FC_TOKEN` is an HS256 JWT with `sub` = user id and claims `email` and `roles`. The cookie is HttpOnly, `SameSite=Lax`, `Path=/` and lasts 1 hour. The OAuth2 resource server validates it.
- **Invalid cookies:** an invalid or expired cookie is ignored, so the request continues anonymously.
- **CSRF:**
  - The `XSRF-TOKEN` cookie is readable by JavaScript.
  - Clients must echo it in the `X-XSRF-TOKEN` header on POST, PUT, PATCH and DELETE.
  - `GET /api/auth/csrf` returns `{token}` and sets the cookie.
  - `/api/auth/login` and `/api/auth/register` are exempt from CSRF and rate-limited instead.
  - The cookie JWT is resolved after the CSRF filter, so cookie-authenticated writes always need the CSRF header. Requests that carry an explicit `Authorization: Bearer` header are exempt, which is Spring's default.
- **Login rate limit:** 5 failed attempts per minute per (IP, email). After that the endpoint returns 429, even for the correct password.
- **Errors:** RFC 7807 `application/problem+json`. Validation errors add an `errors` map from field to message.
- **Headers:** CSP `default-src 'none'; frame-ancestors 'none'`, `X-Frame-Options: DENY`, `nosniff` and a strict referrer policy.
- **Checkout:** runs in one transaction and locks the purchased product rows with `SELECT ... FOR UPDATE` (`@Lock(PESSIMISTIC_WRITE)`), in id order. The last unit can only be sold once, and the losing buyer gets `409 Only N left for <product>`.

## Tests

```bash
./mvnw test
```

The tests are MockMvc integration tests on in-memory H2 in MySQL mode, using the `test` profile. They cover:

- Auth: register, login, me, logout, 401, 409, 429, CSRF, and the OAuth provider toggle.
- Catalogue, cart and checkout stock rules, including a real concurrent race for the last unit.
- Order cancellation, and admin access and status-transition rules.

## Layout

```
src/main/java/com/freshcart/
  auth/      register/login/logout/me, JWT issuing, cookies, rate limiter, OAuth2 handlers, admin seeder
  user/      users, addresses, profile/password endpoints
  catalog/   categories, products, admin product CRUD service
  cart/      cart items
  order/     checkout, orders, status transitions
  message/   contact form
  admin/     admin endpoints and dashboard stats
  common/    ProblemDetail handler, paging, money helpers
  config/    security, JWT, OAuth2 client registrations
src/main/resources/db/migration/  V1__schema.sql, V2__seed.sql
```
