# Database

## Server

| Item | Value |
|---|---|
| Engine | PostgreSQL 16 (`D:\PostgreSQL\16`) |
| Service | `postgresql-x64-16` (running) |
| Host / port | `localhost` / `5432` |
| Database | `login_test_db` |
| Owner | `postgres` |
| Encoding | UTF8 |
| Authentication | `scram-sha-256` (`pg_hba.conf`) |

The database was created through the existing server connection that DBeaver
already uses (`PostgreSQL@localhost`). Only the database was created; no other
database was changed.

## Migration tool

Flyway runs on startup (`spring-boot-starter-flyway`) and applies versioned SQL
files from `src/main/resources/db/migration`. Hibernate runs with
`ddl-auto=validate`, so it checks the schema but never changes it.

| Version | File | Purpose |
|---|---|---|
| V1 | `V1__create_users_table.sql` | `users` table, checks, unique and search indexes |

Flyway keeps its history in `public.flyway_schema_history`.

## Table `users`

| Column | Type | Constraints |
|---|---|---|
| `id` | `BIGINT` | primary key, identity |
| `first_name` | `VARCHAR(100)` | not null |
| `last_name` | `VARCHAR(100)` | not null |
| `user_name` | `VARCHAR(100)` | not null, unique (case-insensitive), length >= 3 |
| `email` | `VARCHAR(150)` | not null, unique (case-insensitive), simple format check |
| `password` | `VARCHAR(255)` | not null, BCrypt hash |
| `enabled` | `BOOLEAN` | not null, default true |
| `role` | `VARCHAR(30)` | not null, `ADMIN` or `USER` (check constraint) |
| `created_at` | `TIMESTAMP` | not null, set by Hibernate |
| `updated_at` | `TIMESTAMP` | not null, set by Hibernate |

Indexes:

- `ux_users_user_name_lower` unique on `lower(user_name)`
- `ux_users_email_lower` unique on `lower(email)`
- `ix_users_role`, `ix_users_enabled`, `ix_users_created_at`

The case-insensitive unique indexes keep `Admin` and `admin` from existing
twice, together with the service checks that return a friendly Persian error.

## First administrator

When the table is empty, `DataInitializer` creates one administrator from the
`ADMIN_*` environment variables. The user name defaults to `admin` in
`application.yml`, and the password comes from `ADMIN_PASSWORD`. Change the
password after the first login.

## Viewing the data in DBeaver

1. Open the existing connection `PostgreSQL@localhost`.
2. Right-click the connection and choose **Refresh** so the new database
   appears.
3. Open `login_test_db` → `public` → `Tables` → `users`.
4. To see the queries:
   ```sql
   SELECT id, user_name, first_name, last_name, role, enabled, created_at FROM users ORDER BY id;
   SELECT version, description, success FROM flyway_schema_history ORDER BY installed_rank;
   ```

## Useful psql check

```bash
PGPASSWORD=... psql -h localhost -U postgres -d login_test_db -c "\d users"
```
