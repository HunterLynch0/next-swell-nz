# Breakline NZ

Breakline NZ is a map-first New Zealand surf forecasting web application. The
current interactive-map prototype combines a responsive React interface,
MapLibre GL JS, ten known surf spots, local favourites, and the existing Spring
Boot health API.

## Repository structure

- `frontend/` — React, TypeScript, and Vite single-page application
- `backend/` — Spring Boot API built with Java 21 and Gradle
- `docs/` — reserved for project documentation

## Prerequisites

- Node.js 20.19+ or 22.12+ (Vite 8 requirement)
- npm
- Java 21

The backend includes the Gradle wrapper, so a separate Gradle installation is
not required.

## Frontend setup

```sh
cd frontend
npm install
npm run dev
```

The frontend runs at <http://localhost:5173>. It requests backend health from
`http://localhost:8080/api/health` and downloads its temporary demo map style
from `https://demotiles.maplibre.org/style.json`.

## Backend setup

On macOS or Linux:

```sh
cd backend
./gradlew bootRun
```

On Windows:

```powershell
cd backend
.\gradlew.bat bootRun
```

The backend runs at <http://localhost:8080>. Its health endpoint returns:

```json
{
  "status": "UP",
  "application": "Breakline NZ"
}
```

## Development commands

Run these commands from `frontend/`:

```sh
npm run dev
npm run build
npm run lint
npm run test
npm run test:watch
```

Run these commands from `backend/`:

```sh
./gradlew bootRun
./gradlew build
./gradlew test
```

## Tests

Frontend tests use Vitest, React Testing Library, jest-dom, and jsdom:

```sh
cd frontend
npm test
```

Backend tests use JUnit 5 and Spring MockMvc:

```sh
cd backend
./gradlew test
```

## Current milestone

- Interactive MapLibre map centred on New Zealand
- Navigation controls, loading/error states, and lifecycle cleanup
- Ten accessible prototype surf-spot markers
- Searchable, responsive spot sidebar with desktop collapse/mobile drawer
- Selected spot fly-to behaviour and prototype forecast details
- Starred spots persisted defensively in localStorage
- TanStack Query and a typed browser Fetch API health request
- Preserved backend connection loading, success, and failure states
- Spring Boot health DTO and `GET /api/health`
- Local CORS access for `http://localhost:5173`
- Behavioural frontend tests that do not require WebGL or downloaded tiles

The map currently uses MapLibre's public demonstration tile style. It is a
development dependency, not a production map service. All forecast values are
hardcoded demonstration data. Surf-spot coordinates are initial prototype seed
coordinates and must be verified before production use.

See [`docs/architecture.md`](docs/architecture.md) for map lifecycle, selection,
favourites, and future data-source design.

## Recommended next milestone

Move public surf-spot records behind a small typed backend endpoint while
keeping the current prototype forecasts deterministic and local. Validate the
seed coordinates, define a production-ready map-style strategy, and preserve
the frontend component boundaries. Real forecast providers, databases,
authentication, and AI should remain separate later milestones.
