# Breakline NZ architecture

## Spot source of truth

PostgreSQL is the source of truth for known surf-spot identity and location:
database ID, stable slug, name, region, latitude, longitude, spot type, and
visibility. The frontend no longer contains primary identity or coordinate
records.

Flyway exclusively owns schema creation and evolution. Versioned SQL migrations
create `surf_spot` and seed the ten prototype known spots. Hibernate runs with
`ddl-auto=validate`, so entity mappings are checked against the migrated schema
without Hibernate creating or altering database objects.

The seed coordinates originated in the map prototype and must be verified
against an authoritative source before production.

## Backend entity-to-DTO flow

The backend `spot` package separates persistence and HTTP concerns:

1. `SurfSpotRepository` queries only `KNOWN` and `PUBLIC` rows and orders lists
   by name.
2. `SurfSpotService` owns the read-only transactional use cases and maps
   entities to immutable `SurfSpotResponse` records.
3. `SurfSpotController` exposes `GET /api/spots` and `GET /api/spots/{id}` and
   delegates directly to the service.
4. `SurfSpotExceptionHandler` turns missing public records into a consistent
   404 response.

JPA entities never cross the controller boundary. Enum values are persisted as
strings so database records remain readable and stable if enum declaration
order changes.

Only public known spots are listed. A direct lookup also requires public
visibility, preventing a private record from being exposed through the public
endpoint.

## Frontend TanStack Query flow

The API base URL is centralized in `frontend/src/api/config.ts` and comes from
`VITE_API_BASE_URL`, with a local `http://localhost:8080` fallback.

`getSpots` uses the browser Fetch API and validates the unknown JSON response
before returning typed `SurfSpot` values. `App` owns the `['spots']` TanStack
Query and passes the resulting array to the existing UI boundaries:

1. `Sidebar` searches and selects API spots.
2. `SurfMap` creates markers from API longitude/latitude and preserves fly-to
   behavior.
3. `App` keeps selection by database ID.
4. `useStarredSpots` persists valid database IDs in localStorage.
5. Loading, retryable failure, and empty-response states are explicit.

The health query remains independent, so the existing backend indicator keeps
its loading/success/failure behavior.

## Prototype forecast-data boundary

Temporary rating, swell, wind, tide, and summary fields are intentionally not in
the database. They live in
`frontend/src/features/spots/prototypeConditions.ts`, keyed by the stable backend
slug. API spots are enriched for display only after they are fetched.

An API spot without configured prototype conditions receives a safe
“not available” display instead of throwing. This makes the persistent spot
catalog independently extensible while keeping demonstration forecast data
clearly non-authoritative.

## Interactive map ownership and lifecycle

`App` owns product-level UI state: selected database spot ID, sidebar state, and
starred IDs. `SurfMap` owns the MapLibre instance because it owns the map
container DOM node.

The map component creates one MapLibre map, adds navigation controls, listens
for load/errors, observes container resizing, and cleans up observers, listeners,
markers, and the map instance. API data changes replace accessible HTML markers
without rebuilding the rest of the application. Longitude/latitude order and
smooth selection movement remain unchanged.

## Why mutations are deferred

The public API intentionally has no POST, PATCH, or DELETE endpoints. Creating
or editing spots requires authentication, ownership, and private-by-default
rules. Adding mutations before those controls would risk publicly exposing
user-created locations. These endpoints are deferred to a later authenticated
milestone.
