#!/usr/bin/env bash
# Start the application locally with credentials from .env
set -euo pipefail
cd "$(dirname "$0")/.."

if [ -f .env ]; then
    set -a
    # shellcheck disable=SC1091
    . ./.env
    set +a
else
    echo "No .env file found. Copy .env.example to .env and fill in DB_PASSWORD."
    exit 1
fi

if [ -z "${DB_PASSWORD:-}" ]; then
    echo "DB_PASSWORD is empty. Set it in .env."
    exit 1
fi

REPO="$(pwd)/.m2repo"
echo "Building with local Maven repository: $REPO"
./mvnw -q -Dmaven.repo.local="$REPO" -DskipTests package

echo "Starting on http://localhost:${SERVER_PORT:-8080}"
exec java -jar target/login-test-1.0.0.jar
