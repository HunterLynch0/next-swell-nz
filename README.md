# Breakline NZ

Breakline NZ is a map-first New Zealand surf forecasting web application. The
current milestone stores public known-spot identity and location data in
PostgreSQL, exposes it through Spring Boot, and loads it into the React/MapLibre
interface with TanStack Query.

## Repository structure

- `frontend/` — React, TypeScript, Vite, TanStack Query, and MapLibre
- `backend/` — Spring Boot API built with Java 21 and Gradle
- `docs/` — architecture documentation

## Prerequisites

- Node.js 20.19+ or 22.12+
- npm
- Java 21
- PostgreSQL

The Gradle wrapper is included.

## Environment

Copy the safe example and replace the local database password:

```sh
cp .env.example .env
```

Required variables:

```dotenv
DB_URL=jdbc:postgresql://localhost:5432/breakline_nz
DB_USERNAME=breakline
DB_PASSWORD=replace-with-a-local-development-password
VITE_API_BASE_URL=http://localhost:8080
```

`DB_*` variables are backend-only. Do not prefix database credentials with
`VITE_`; Vite-prefixed values are exposed to browser code.

## Create the local database

The following example uses PostgreSQL command-line tools and a dedicated local
role. Choose your own development password:

```sh
createuser --pwprompt breakline
createdb --owner=breakline breakline_nz
```

The application role needs permission to create and alter objects in this
database because Flyway owns schema migrations.

## Start the backend

Load the root `.env` into the shell, then start Spring Boot:

```sh
cd backend
set -a
source ../.env
set +a
./gradlew bootRun
```

On startup, Flyway applies pending versioned migrations in
`backend/src/main/resources/db/migration`. `V1` creates `surf_spot`; `V2` seeds
the ten public known spots. Hibernate uses `ddl-auto=validate`, so it verifies
the migrated schema but never creates or modifies it.

Inspect the API:

```sh
curl http://localhost:8080/api/health
curl http://localhost:8080/api/spots
curl http://localhost:8080/api/spots/1
```

Missing spot IDs return a small `SPOT_NOT_FOUND` JSON response with HTTP 404.

## Start the frontend

In a second shell:

```sh
cd frontend
set -a
source ../.env
set +a
npm install
npm run dev
```

The frontend runs at <http://localhost:5173>. `VITE_API_BASE_URL` defaults to
`http://localhost:8080` when omitted. The temporary demo map style is downloaded
from `https://demotiles.maplibre.org/style.json`.

## Verification commands

Frontend:

```sh
cd frontend
npm run lint
npm test
npm run build
```

Backend tests mock the repository/controller boundaries and do not require a
running PostgreSQL instance:

```sh
cd backend
./gradlew test
./gradlew build
```

## Current milestone and limitations

- PostgreSQL is the source of truth for known-spot IDs, slugs, names, regions,
  coordinates, type, and visibility.
- Only public known spots are returned by `GET /api/spots`.
- The API is read-only; POST, PATCH, and DELETE are deferred until
  authentication and ownership rules exist.
- Forecast ratings, swell, wind, tide, and summaries remain temporary frontend
  demonstration data keyed by stable spot slug.
- Prototype seed coordinates must be checked against an authoritative source
  before production use.
- The MapLibre demo tile service is not a production map provider.
- Authentication, user-created spots, marine/tide APIs, AI, forecast
  persistence, Docker, payments, and deployment are not included.

See [docs/architecture.md](docs/architecture.md) for the data flow and ownership
boundaries.
