# Setup

## What you need

| Tool | Version used here | Check |
|---|---|---|
| Java JDK | 21.0.12.1 (`C:\Program Files\Java\jdk-21.0.12.1`) | `java -version` |
| Maven | 3.9.11 through the project wrapper (`mvnw`) | `./mvnw -v` |
| PostgreSQL | 16, service `postgresql-x64-16` | `pg_isready -h localhost -p 5432` |
| DBeaver | Ultimate, connection `PostgreSQL@localhost` | — |

Maven is not on the PATH on this machine, so always use the wrapper.

> Note about this machine: the default Maven repository (`~/.m2/repository`)
> contains zero-filled (broken) jars. The project therefore uses its own local
> repository. `scripts/` set `-Dmaven.repo.local` for you; see below.

## 1. Database

The database `login_test_db` already exists on the local server and is empty of
application tables before the first start. If you must create it again:

```bash
psql -h localhost -U postgres -d postgres -c "CREATE DATABASE login_test_db WITH ENCODING 'UTF8' TEMPLATE template0;"
```

Flyway creates the `users` table the first time the application starts.

## 2. Secrets

Copy `.env.example` to `.env` and fill it in:

```bash
cp .env.example .env
```

`.env` is in `.gitignore`. Never commit it.

If you prefer environment variables, set the same names in your shell.

| Variable | Default | Meaning |
|---|---|---|
| `DB_HOST` | `localhost` | PostgreSQL host |
| `DB_PORT` | `5432` | PostgreSQL port |
| `DB_NAME` | `login_test_db` | database |
| `DB_USERNAME` | `postgres` | database user |
| `DB_PASSWORD` | — | **required** |
| `SERVER_PORT` | `8080` | HTTP port |
| `SESSION_COOKIE_SECURE` | `false` | set `true` behind HTTPS |
| `APP_ALLOWED_ORIGINS` | `http://localhost:8080,http://127.0.0.1:8080` | CORS origins |
| `ADMIN_USERNAME` | `admin` | first administrator |
| `ADMIN_PASSWORD` | — | **required** for the first administrator |
| `ADMIN_EMAIL` | `admin@login-test.local` | first administrator email |
| `ADMIN_FIRST_NAME` / `ADMIN_LAST_NAME` | `مدیر` / `سیستم` | display name |

## 3. Start the backend

```bash
./scripts/run-local.sh
```

The script loads `.env`, builds the jar with the project-local Maven repository
and starts it. Or do it by hand:

```bash
export DB_PASSWORD='your-password'
./mvnw -Dmaven.repo.local=.m2repo -DskipTests package
java -jar target/login-test-1.0.0.jar
```

On Windows PowerShell:

```powershell
.\scripts\run-local.ps1
```

Startup log should show:

```
Flyway ... Successfully applied 1 migration to schema "public", now at version v1
Tomcat started on port 8080
Seeded first administrator account 'admin'.
```

## 4. Access the application

| Page | URL |
|---|---|
| Login | <http://localhost:8080/> |
| Register | <http://localhost:8080/register.html> |
| Dashboard | <http://localhost:8080/dashboard.html> |

Sign in with the administrator account from your `.env` values (`ADMIN_USERNAME`
and `ADMIN_PASSWORD`), then change the password in **پروفایل من**.

## 5. Test the API by hand

```bash
# token
curl -c c.txt http://localhost:8080/api/auth/csrf

# login
curl -b c.txt -c c.txt -H "Content-Type: application/json" \
     -H "X-XSRF-TOKEN: <token>" \
     -d '{"userName":"admin","password":"<your-admin-password>","rememberMe":false}' \
     http://localhost:8080/api/users/login

# list users with the session
curl -b c.txt "http://localhost:8080/api/users?q=&page=0&size=10"
```

On Windows Git Bash, send Persian JSON from a file
(`--data-binary @payload.json`) because the console code page can corrupt
non-ASCII command arguments. Browsers send UTF-8 correctly.

## 6. View the database in DBeaver

1. Right-click the connection `PostgreSQL@localhost` → **Refresh**.
2. Expand `login_test_db` → `public` → `Tables` → `users`.
3. Right-click `users` → **View Data**.

## 7. Stop the application

`Ctrl+C` in the terminal that runs the jar, or kill the `java` process.
