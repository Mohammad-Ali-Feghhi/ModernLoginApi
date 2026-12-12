# Architecture

## Layers

```
Browser (HTML + CSS + Vanilla JS)
        │  fetch (JSON, session cookie, X-XSRF-TOKEN)
        ▼
Controller  com.logintest.controller
        │  DTO in / DTO out
        ▼
Service     com.logintest.service
        │
        ▼
Repository  com.logintest.repository (Spring Data JPA)
        │
        ▼
Hibernate ORM  →  PostgreSQL 16 (login_test_db)
```

Rules used in this project:

- Controllers only translate HTTP. They contain no business rules.
- Services own the business rules: uniqueness, password hashing, role checks,
  protection of the last administrator.
- Entities are never serialized. Every response is a DTO record
  (`UserResponse`, `PageResponse`, `UserStatsResponse`).
- All errors go through `GlobalExceptionHandler` (`@RestControllerAdvice`).

## Packages

| Package    | Contents |
|------------|----------|
| `config`   | `SecurityConfig` (filter chain, CSRF, CORS, password encoder), `DataInitializer` (first admin) |
| `controller` | `UserController` (`/api/users`), `AuthController` (`/api/auth/csrf`) |
| `dto`      | Request and response records with Bean Validation annotations |
| `entity`   | `User`, `Role` |
| `exception`| `ApiException` family and the global handler |
| `repository` | `UserRepository` |
| `security` | `CustomUserDetailsService` |
| `service`  | `UserService`, `AuthService` |

## Authentication flow

1. The page calls `GET /api/auth/csrf`. Spring Security writes an
   `XSRF-TOKEN` cookie and returns the same token in the body.
2. The page posts `{userName, password, rememberMe}` to
   `POST /api/users/login` with the `X-XSRF-TOKEN` header.
3. `AuthService` asks the `AuthenticationManager`. The
   `DaoAuthenticationProvider` loads the account with
   `CustomUserDetailsService` and compares the BCrypt hash.
4. On success the service builds a `SecurityContext`, calls
   `changeSessionId()` (session fixation protection) and stores the context in
   the `HttpSession`. `rememberMe` gives the session a 7 day idle timeout,
   otherwise 30 minutes.
5. Later requests carry the session cookie and are authorised by the filter
   chain:

| Method and path | Access |
|---|---|
| `POST /api/users/register`, `POST /api/users/login`, `GET /api/auth/csrf` | public |
| `GET /api/users/me` | any signed-in user |
| `GET /api/users`, `GET /api/users/search`, `GET /api/users/stats`, `GET /api/users/{id}` | `ROLE_ADMIN` |
| `PUT /api/users/{id}` | signed in; the service allows only self or admin |
| `DELETE /api/users/{id}` | `ROLE_ADMIN` |

6. `POST /api/users/logout` clears the context and invalidates the session.

## Security decisions

- BCrypt strength 12. Hashes are 60 characters, never returned.
- CSRF is enabled for every state-changing request. The token is a cookie the
  JavaScript reads and echoes in a header, so it works with `fetch` and cannot
  be read by another site.
- The session cookie is `HttpOnly`, `SameSite=Lax`. Set
  `SESSION_COOKIE_SECURE=true` behind HTTPS.
- CORS allows only the origins in `APP_ALLOWED_ORIGINS`, with credentials.
- Validation runs on the server with Jakarta Bean Validation. The browser
  validation is only a convenience.
- A regular user cannot promote themselves: `role` and `enabled` are ignored
  unless the caller is an administrator.
- The last administrator cannot be deleted or demoted.

## Frontend

Three static pages are served by Spring Boot:

- `/` (or `/index.html`) login
- `/register.html` registration
- `/dashboard.html` application shell with three views: overview, users,
  profile

`js/api.js` holds the fetch wrapper (CSRF, JSON, error objects), the toast
system and Persian formatters. `js/dashboard.js` renders the views and dialogs.
No framework and no build step are used.
