# REST API

Base URL: `http://localhost:8080`

All request and response bodies are JSON in UTF-8. Authenticated calls use the
`LOGINTEST_SESSION` cookie. Every non-GET call also needs the CSRF header.

## CSRF

### GET /api/auth/csrf

Returns the token for the `X-XSRF-TOKEN` header.

```json
{ "token": "0f1c...", "headerName": "X-XSRF-TOKEN" }
```

## Authentication

### POST /api/users/login

```json
{ "userName": "admin", "password": "<your-admin-password>", "rememberMe": true }
```

- `200` → `UserResponse`, session cookie set
- `401` → wrong credentials or disabled account
- `400` → empty field
- `403` → missing CSRF token

### POST /api/users/logout

`200 { "message": "با موفقیت خارج شدید." }` and the session ends.

### POST /api/users/register

```json
{
  "firstName": "سارا",
  "lastName": "محمدی",
  "userName": "sara.mohammadi",
  "email": "sara@example.com",
  "password": "Sara12345"
}
```

- `201` → `UserResponse` (role `USER`)
- `400` → validation error with `fieldErrors`
- `409` → duplicate user name or email

## Users

`UserResponse`:

```json
{
  "id": 1,
  "firstName": "مدیر",
  "lastName": "سیستم",
  "userName": "admin",
  "email": "admin@login-test.local",
  "enabled": true,
  "role": "ADMIN",
  "createdAt": "2026-12-12T14:13:05.58",
  "updatedAt": "2026-12-12T14:13:05.58"
}
```

| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/api/users/me` | signed in | Current account |
| GET | `/api/users?q=&page=0&size=10` | admin | `q` searches name, user name, email. `size` max 50. Sorted newest first |
| GET | `/api/users/search?q=&page=&size=` | admin | Same as the list endpoint (alias) |
| GET | `/api/users/stats` | admin | Dashboard counters |
| GET | `/api/users/{id}` | admin | `404` if missing |
| PUT | `/api/users/{id}` | admin, or the owner | See body below |
| DELETE | `/api/users/{id}` | admin | `409` for the last administrator |

`PageResponse`:

```json
{
  "content": [ "…UserResponse…" ],
  "page": 0,
  "size": 10,
  "totalElements": 42,
  "totalPages": 5,
  "first": true,
  "last": false
}
```

`UserStatsResponse`:

```json
{
  "totalUsers": 42,
  "activeUsers": 40,
  "inactiveUsers": 2,
  "adminUsers": 3,
  "regularUsers": 39,
  "createdInLastWeek": 5
}
```

### PUT body

```json
{
  "firstName": "سارا",
  "lastName": "محمدی",
  "userName": "sara.mohammadi",
  "email": "sara@example.com",
  "password": "",
  "enabled": true,
  "role": "USER"
}
```

- Blank `password` keeps the current one.
- `role` and `enabled` change only when an administrator calls the endpoint.

## Errors

```json
{
  "timestamp": "2026-12-12T10:43:36.80Z",
  "status": 400,
  "message": "قالب ایمیل درست نیست.",
  "fieldErrors": { "email": "قالب ایمیل درست نیست." },
  "path": "/api/users/register"
}
```

| Status | Meaning |
|---|---|
| 400 | validation or unreadable body |
| 401 | not signed in, or wrong credentials |
| 403 | missing CSRF token or not enough rights |
| 404 | user does not exist |
| 405 | wrong HTTP method |
| 409 | duplicate value or last-admin protection |
| 500 | unexpected server error (details only in the log) |
