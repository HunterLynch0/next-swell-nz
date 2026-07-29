# Breakline NZ architecture

## Interactive map ownership and lifecycle

`App` owns product-level UI state: the selected surf-spot ID, sidebar state, and
starred IDs. `SurfMap` owns the MapLibre GL JS instance because it alone owns
the map container DOM node.

The map component creates one MapLibre `Map` in a React effect, adds navigation
controls, registers style load/error listeners, and observes its container with
`ResizeObserver`. Its cleanup disconnects the observer, removes event
listeners, and removes the map. A ref guard plus complete cleanup prevents
duplicate live instances when React StrictMode intentionally remounts effects
during development.

The demo style URL is isolated in `features/map/config.ts`. It is temporary and
can be replaced without changing component lifecycle code.

HTML markers currently have their own lifecycle inside `SurfMap`. Each marker
has an accessible button element, a click listener, and an associated MapLibre
`Marker`. Every listener and marker is removed when the marker effect reruns or
the component unmounts.

## Surf-spot data model

`SurfSpot` is the single TypeScript interface for prototype spots. It includes:

- stable ID, name, and region
- latitude and longitude
- temporary rating
- temporary swell height, direction, and period
- temporary wind and tide descriptions
- temporary forecast summary

The ten records in `features/spots/data.ts` are hardcoded prototype data. Their
coordinates are initial seed coordinates and must be checked against an
authoritative source before production use. Forecast values are demonstration
content and must not be used for surf or safety decisions.

## Selection flow

`App` is the selection coordinator:

1. A sidebar row or marker passes a typed `SurfSpot` to `App`.
2. `App` stores its ID and derives the selected spot from the canonical data.
3. `SurfMap` receives the selection and uses `flyTo` for a closer view.
4. `Sidebar` receives the ID and highlights the corresponding row.
5. `SpotDetails` receives the selected spot and displays its prototype data.

Keeping the selection outside MapLibre means mobile/desktop panels and future
backend data can share the same state without querying map internals.

## Favourites persistence

`useStarredSpots` owns a set of starred IDs and persists it as a JSON string in
localStorage under `breakline-nz:starred-spots`. Initial parsing treats missing,
malformed, non-array, non-string, and unknown IDs safely. Storage failures do
not prevent in-memory starring during the current session.

Both sidebar rows and the details panel call the same toggle function, so the
Starred section updates immediately without global state.

## Transition to backend spot data

Hardcoded `SURF_SPOTS` should eventually be replaced by a typed backend endpoint
accessed through the existing TanStack Query layer. The `SurfSpot` contract can
become an API DTO mapping boundary, while `App`, `Sidebar`, `SpotDetails`, and
`SurfMap` continue receiving typed spot arrays.

The backend must continue to protect private or user-created spots. Public map
data and private user data should not be combined into a publicly cacheable
response.

## Transition to GeoJSON and clustering

Ten prototype points are practical as HTML markers. With a larger dataset,
spots should be converted to a typed GeoJSON feature collection and registered
as a MapLibre source. Symbol/circle layers and clustering should then replace
individual marker DOM nodes.

The current map boundary makes that migration local: the component can change
its rendering mechanism while preserving the same `spots`, `selectedSpot`, and
`onSelectSpot` interface.
