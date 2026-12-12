# آرکا — Persian login and user management

A Spring Boot + PostgreSQL application with a Persian, RTL, glass-and-light
interface. Registration, session login, role based access, full user CRUD,
search and a dashboard.

## Stack

- Java 21, Spring Boot 4.0.8, Maven
- Spring Web MVC, Spring Data JPA, Hibernate 7
- Spring Security 7, BCrypt (strength 12), session + CSRF cookie
- Flyway migrations, PostgreSQL 16
- HTML5, CSS3, Vanilla JavaScript (no framework, no build step)
- Vazirmatn font, self-hosted

## Quick start

```bash
cp .env.example .env      # then set DB_PASSWORD
./scripts/run-local.sh    # builds and starts on http://localhost:8080
```

Windows: `.\scripts\run-local.ps1`

Then open <http://localhost:8080/> and sign in with the seeded administrator.
Its user name and password come from `ADMIN_USERNAME` and `ADMIN_PASSWORD` in
your `.env` file. Change the password in **پروفایل من**.

## Features

- Login with case-insensitive user name, BCrypt verification, remember me,
  show/hide password, Persian error messages, loading and success states.
- Registration with server validation, password strength meter, automatic
  sign-in.
- Dashboard with statistics, recent users, Persian dates and numbers.
- User management for administrators: search, pagination, create, edit, role
  change, enable/disable, delete with confirmation.
- Profile editing for every signed-in user.
- Protected API, CSRF protection, CORS allow-list, uniform JSON errors.

## Project layout

```
src/main/java/com/logintest/
  config/       SecurityConfig, DataInitializer
  controller/   UserController, AuthController
  dto/          request and response records
  entity/       User, Role
  exception/    ApiException family, GlobalExceptionHandler
  repository/   UserRepository
  security/     CustomUserDetailsService
  service/      UserService, AuthService
src/main/resources/
  application.yml
  db/migration/V1__create_users_table.sql
  static/       index.html, register.html, dashboard.html, css, js, fonts, img
docs/           ARCHITECTURE, DATABASE, API, SETUP, UI-DESIGN
scripts/        run-local.sh, run-local.ps1
```

## Documentation

- [docs/SETUP.md](docs/SETUP.md) — database, configuration, run, DBeaver
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — layers, auth flow, security
- [docs/DATABASE.md](docs/DATABASE.md) — schema, indexes, migrations
- [docs/API.md](docs/API.md) — endpoints and error format
- [docs/UI-DESIGN.md](docs/UI-DESIGN.md) — visual system and interaction rules

## Notes for this machine

- Maven is not on the PATH; use `./mvnw`. The scripts build with the local
  repository `.m2repo` (git-ignored) because the default `~/.m2/repository`
  contains broken jars.
- PostgreSQL 16 runs as the Windows service `postgresql-x64-16` on port 5432.
  Database `login_test_db` is already created and visible in DBeaver.
- `.env` holds your database password and is git-ignored.
