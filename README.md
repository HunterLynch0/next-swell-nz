# Breakline NZ

Breakline NZ is a map-first New Zealand surf forecasting web application. This
initial milestone establishes a responsive React frontend, a Spring Boot API,
and a verified connection between them. It intentionally uses placeholder map
and sidebar areas while the product foundation is established.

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
`http://localhost:8080/api/health`.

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

- Full-viewport, responsive application shell
- Placeholder surf-spots sidebar and New Zealand surf map area
- TanStack Query and a typed browser Fetch API health request
- Backend connection loading, success, and failure states
- Spring Boot health DTO and `GET /api/health`
- Local CORS access for `http://localhost:5173`
- Frontend and backend test foundations

MapLibre GL JS is installed for the next map milestone but is deliberately not
initialized yet.

## Recommended next milestone

Build the first real MapLibre map experience: render New Zealand as the primary
visual surface, establish an initial map style and viewport, and add a small set
of public surf-spot markers backed by deterministic local data. Database,
authentication, forecast providers, and AI should remain out of scope until
their own milestones.
