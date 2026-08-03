# Next Swell NZ architecture

## Public spot boundary

PostgreSQL remains the source of truth for known spot identity and location.
Flyway owns schema evolution, while Hibernate only validates mappings. Public
`GET /api/spots` and `GET /api/spots/{id}` remain available without login and
only expose public records.

The frontend obtains spots with TanStack Query and passes them through the
existing sidebar, ID-based selection, details, and MapLibre GeoJSON boundaries.

## Known-spot data boundary

Known and private spots share `surf_spot`, but their database invariants remain
separate:

- imported known spots are `KNOWN`/`PUBLIC` with a null
  `created_by_user_id`;
- user-created spots are `USER_CREATED`/`PRIVATE` with a non-null owner;
- public repositories require `KNOWN` and `PUBLIC`;
- owner routes require the authenticated owner and `USER_CREATED`.

Migration V6 adds nullable `subregion`, `break_type`, `forecast_latitude`,
`forecast_longitude`, `source_name`, and `source_reference`. Nullable metadata
keeps existing private rows valid. `break_type` uses the existing string-enum
mapping style, and database checks constrain its supported values, coordinate
ranges, and the completeness of the optional forecast pair. Public and
favourite DTOs may expose `subregion` and `breakType`; source provenance remains
internal.

The curated source is
`backend/src/main/resources/data/nz-known-surf-spots.csv`. The development
workflow is:

1. Parse the entire UTF-8 CSV with a CSV-aware parser.
2. Validate its exact headers and every row, including stable unique slugs,
   required text, coordinate ranges, boolean classification, break type, and
   complete-or-blank forecast coordinates.
3. Generate an explicit versioned SQL migration from the validated records.
4. Commit both the reviewed CSV and SQL migration.
5. Let Flyway apply the SQL once; application startup never reads the CSV.

V6 inserts ownerless `KNOWN`/`PUBLIC` rows and lets the identity column allocate
IDs. Its `ON CONFLICT (slug) DO NOTHING` clause preserves matching records,
their metadata, IDs, favourites, and foreign keys. It does not truncate,
delete, rewrite private rows, or reset identity state. An applied import
migration is never edited. A reviewed coordinate correction uses a later
versioned migration with an `UPDATE surf_spot ... WHERE slug = ...`; changing
the CSV alone does not mutate a database.

## Live forecast provider boundary

`MarineForecastClient` and `WeatherForecastClient` are the only interfaces the
coordinate forecast service depends on. Their Open-Meteo implementations use
Spring Boot's injected, prototype-scoped `RestClient.Builder`. Boot's
`HttpClientSettings` and `ClientHttpRequestFactoryBuilder` apply the configured
connect and response timeouts without adding a reactive stack or unmanaged HTTP
client.

The client layer deserializes provider-specific records that mirror
Open-Meteo's grid location, timezone, `utc_offset_seconds`, time array, and
nullable measurement arrays. Those records never cross the controller
boundary. `ForecastDataMerger` produces provider-independent immutable response
records for the public API.

Open-Meteo returns local strings such as `2026-07-30T17:00` when a timezone is
requested. Each provider string is parsed as `LocalDateTime`, assigned the
provider-returned `ZoneId`, and converted to an `Instant`. Marine and weather
maps are keyed by those instants, intersected, and sorted chronologically.
This avoids index-based drift and uses timezone rules for daylight-saving
offsets. Invalid timezones and responses without useful shared timestamps fail
as provider-data errors; malformed individual timestamps can be skipped when
other useful hours remain. Short and absent optional arrays produce null fields,
not fabricated zeros.

Transport timeouts map to a safe 503. Provider HTTP errors, malformed JSON, and
invalid provider data map to safe 502 responses using the existing API error
shape. Public errors never include raw provider responses, provider request
URLs, JWTs, or private coordinates.

## Forecast access and cache boundary

`GET /api/spots/{spotId}/forecast` first resolves an exact
`KNOWN/PUBLIC` spot. `GET /api/users/me/spots/{spotId}/forecast` is JWT
protected and first resolves `spotId + authenticated owner + USER_CREATED`.
Another user's private spot and a missing private spot therefore share the same
404 behavior. Neither endpoint accepts coordinates or an owner identifier.

Only after access succeeds does `SurfForecastService` call the externally
proxied, cacheable `CoordinateForecastService`. The Caffeine cache
`surfForecastByCoordinate` stores successful provider-derived coordinate data
for 30 minutes with a maximum of 1,000 entries. Keys round coordinates to three
decimal places using stable locale-independent decimal formatting. User IDs,
spot names, requested spot coordinates, ownership decisions, and exceptions
are not cached. The final response is composed from the currently authorized
spot metadata plus cached grid data, so a shared coordinate cache cannot leak a
private spot identity.

Coordinate selection is pair-based. A spot's stored `forecast_latitude` and
`forecast_longitude` are preferred only when both are non-null; otherwise both
marker coordinates are used. An incomplete forecast pair can never mix with a
marker coordinate. The final selected pair is normalized into the existing
coordinate cache key, while the response continues identifying the authorized
spot and its marker location.

The in-memory cache is intentionally local to one backend process. A future
multi-instance deployment can replace or expand this boundary with a shared
cache without changing provider clients or public DTOs.

## Frontend forecast flow

Selection remains an ID in `App`; the current public/private spot object is
derived from current query data. `useSpotForecast` is disabled with no
selection, uses `['forecast', category, spotId]` keys, routes known spots to the
public path and owned spots to the authenticated path, and passes TanStack
Query's abort signal to `fetch`. A key change has no previous-spot placeholder,
and logout removes all private forecast entries while preserving public cache
entries.

The display milestone is frontend-only. `ForecastPanel` receives normalized
query data and owns only a selected local-date key; it does not fetch data or
duplicate forecast hours into state. `CurrentConditionsSummary`,
`ForecastDayTabs`, `WaveForecastChart`, `WindForecastChart`, and
`HourlyForecastList` are presentation boundaries beneath it. Changing a day
therefore derives a different active slice without changing the TanStack query
key, refetching, or touching MapLibre.

The current summary sorts by the timestamp instant, selects the first entry at
or after now, and falls back to the latest entry. Its label distinguishes a
current, nearest-upcoming, or latest-available hour. Formatting uses the
response timezone for display. Day grouping deliberately uses the calendar
prefix of each validated offset-aware API timestamp, preserving the explicit
New Zealand local date instead of converting it to a UTC or browser-local date.
Available groups stay chronological, “Today” is chosen when present, and the
first available group is the fallback. A selected key is retained across a
same-spot refetch only while that day remains available, and a different
`spotId` resets to the appropriate default.

Chart series are memoized from the active day's hours only. Responsive SVG
view boxes plot total wave, primary swell, optional meaningful secondary swell,
sustained wind, and gusts from a zero baseline. Nulls remain gaps rather than
zero or interpolated points. Line patterns, point shapes, legends, accessible
names, sparse local-time ticks, and the textual hourly list keep the charts
understandable without hover. The hourly list renders only the active day's
chronological entries and shares the detail panel's single vertical scroll
container.

Formatting utilities preserve genuine zeroes, use restrained placeholders for
missing individual metrics, and normalize the existing 16-point “coming from”
direction convention. Empty chart series, an empty successful response,
loading, and retryable API failure each have separate UI states. Retrieval time,
model grid coordinates, Open-Meteo attribution, and the marine-safety note
remain visible. Tide, rating, best-window, and AI features remain outside this
boundary.

## Authentication flow

`app_user` stores normalized email, BCrypt password hash, display name, and
creation time. Registration and login requests pass through validated immutable
DTOs into `AuthenticationService`:

1. Registration trims/lowercases email, rejects duplicates, hashes the password,
   stores the entity, and returns a token DTO.
2. Login applies the same normalization and returns one generic invalid-
   credentials response whether the email is absent or the password is wrong.
3. Controllers return DTOs only; hashes and entities never cross the HTTP
   boundary.

`POST /api/auth/register` and `POST /api/auth/login` are public.
`GET /api/auth/me` requires a valid bearer token and resolves the current
database user from the JWT subject.

## Token flow

The backend uses Spring Security OAuth2 Resource Server JWT support rather than
a handwritten parser. `JWT_SECRET` creates a shared HS256 encoder/decoder key.
Tokens contain:

- user database ID as `sub`
- normalized email claim
- issuer, issued-at, and one-hour expiry

Security is stateless. Missing/invalid tokens and forbidden requests return
small JSON errors. The local CORS configuration permits the Vite origin,
required methods, `Content-Type`, and `Authorization`.

The frontend stores the access token through
`features/auth/tokenStorage.ts` only. `AuthProvider` restores `/api/auth/me`,
owns authenticated user state, and supplies login/register/logout actions.
Authenticated API functions explicitly pass the token to the central fetch
utility, which adds the bearer header.

LocalStorage token persistence is an MVP compromise and needs production
hardening against XSS and token lifecycle risks.

## User ownership and favourite boundary

`user_favourite` uses `(user_id, surf_spot_id)` as its primary key. The user
foreign key cascades deletion, preventing orphan favourites and duplicate rows.

Every favourite controller derives ownership exclusively from the authenticated
JWT subject. There is no user-ID request parameter. The service verifies the
database user and public spot, and repository queries always scope by that
user. Lists are ordered by spot name. PostgreSQL `ON CONFLICT DO NOTHING` makes
add idempotent; scoped DELETE makes removal idempotent.

Private or unavailable spots produce 404 and are not returned as favourites.

## Private user-created spots

Migration `V5` adds nullable `created_by_user_id` and required `updated_at` to
`surf_spot`. Existing known records retain a null owner and remain
`KNOWN/PUBLIC`. A database check requires every user-created record to be
`USER_CREATED/PRIVATE` with a non-null owner. The owner foreign key references
`app_user` with `ON DELETE CASCADE`, and an owner index supports scoped lists.

All `/api/users/me/spots` operations derive the owner from the authenticated JWT
subject. Create requests cannot provide an owner, type, or visibility. Detail,
update, and delete repository queries include both the authenticated owner ID
and `USER_CREATED`; a spot owned by someone else therefore has the same 404
response as a missing spot. The public detail repository query independently
requires `KNOWN` and `PUBLIC`.

User-facing private spot DTOs expose stable UUID-suffixed slugs, names, optional
regions, coordinates, type, visibility, and timestamps. They never expose an
owner identifier. The random slug suffix avoids sequential database or owner
information.

## Anonymous versus authenticated favourites

Anonymous users keep the existing numeric spot-ID set in localStorage. When a
login or registration succeeds:

1. Valid anonymous IDs are read.
2. Each is sent to the authenticated favourite endpoint.
3. Duplicate server rows are ignored safely.
4. The TanStack favourite query is refreshed.
5. Only IDs whose POST succeeded are removed from anonymous storage.

Authenticated star/unstar actions use TanStack Query mutations with optimistic
cache updates, rollback on failure, and server invalidation. Logging out changes
the UI back to anonymous local favourites and does not delete database rows.

## Map-first UI

Authentication uses a compact modal/account chip over the existing map rather
than replacing it with a dashboard. Sidebar search, marker selection, fly-to,
responsive layout, live forecast details, and backend health remain intact.

Authenticated private spots use a separate TanStack Query key and a distinct
**My Spots** section. MapLibre remains a single long-lived instance, but known
and private spots use separate GeoJSON sources and canvas-rendered circle
layers. Public filtering therefore updates only the known source with `setData`;
the private source is not regenerated or removed. Known spots remain cyan,
private spots remain purple, and selection is carried as a GeoJSON property.
This keeps 100-plus permanent spots in the WebGL render cycle rather than
creating one React component or HTML marker per record. The single temporary
placement marker remains an HTML marker managed by an effect.

The placement workflow stores its temporary location only in React state. A
successful create refreshes the authenticated query, selects the server
response, and flies to it. Failed requests retain the form and pending marker.
Cancel, Escape, and logout remove placement state. Logging out also removes
private records from the displayed spot set immediately, even if their
authenticated query remains cached. Private spots are not sent through the
favourite hook and are never stored in localStorage.

## Frontend spot discovery flow

The public `['spots']` TanStack Query still fetches the full known-spot
collection once. `App` owns only `searchText` and `selectedRegion`. A memoized
search index stores one normalized searchable string and one normalized region
per public spot; another derived value filters the original spot objects without
mutating query data or copying the result into state. Text normalization trims
edges, collapses repeated whitespace, lowercases, and removes Unicode combining
marks. Name, region, subregion, and internal slug are searchable.

Region options come from the same public index. Blank regions are discarded,
normalized values provide case-insensitive identity, the first clean source
label is retained, and `localeCompare` orders labels. Private spots never enter
this index, option list, filter, or matching count; their authenticated query
and **My Spots** workflow remain independent.

The filtered public collection feeds both the sidebar result list and known-spot
GeoJSON builder. Public-only changes call `setData` on the existing known source;
private-only changes call `setData` on the existing private source. During a
basemap change, the active `style.load` callback restores both sources from refs
holding the latest filtered public and authorized private data. Point handlers
for both stable layer IDs are registered once when the map is constructed, not
during filtering or style restoration.

Selection remains a database ID resolved against the complete authorized public
and private collections. An effect clears a selected public spot when it leaves
the filtered result, closing its details and forecast view. Public filters do
not clear a private selection. Choosing a result continues through the existing
selection, details, forecast, favourite, and map fly-to flow.

Typing updates GeoJSON but never reframes the camera. The explicit show-results
sequence is the camera boundary: zero results are ignored, one result uses
`flyTo`, and multiple results extend a MapLibre `LngLatBounds` and call
`fitBounds` with responsive padding and a maximum zoom. A sequence guard
prevents later filter renders from replaying the camera action.

Client-side filtering is appropriate for the current roughly 100-record dataset
and has test coverage at 500 records. A substantially larger catalogue should
move normalization and search to an indexed backend query with pagination while
retaining private/public separation and avoiding a request on every raw
keystroke.

## Basemap provider boundary

`features/map/basemaps.ts` is the single provider boundary for LINZ tile and
style URLs, attribution, API-key validation, provider zoom metadata, and
basemap preference persistence. `SurfMap` asks that module for either the
default Aerial raster style or the Topographic StyleJSON URL; it does not embed
provider URLs or credentials itself.

The Aerial mode defines a MapLibre raster source using LINZ WebMercatorQuad
WebP tiles. Topographic mode uses the LINZ `topographic-v2` StyleJSON. Both use
the same `VITE_LINZ_BASEMAPS_API_KEY`, and attribution remains in MapLibre's
visible attribution control. A missing key prevents map construction and
produces a configuration error that never includes credential material.

Changing modes calls `setStyle` on the existing MapLibre instance. The current
center, zoom, bearing, and pitch are captured and restored after `style.load`.
Navigation controls, delegated spot interactions, ResizeObserver integration,
and the temporary placement marker remain attached. Because `setStyle` removes
custom style content, each active `style.load` restores the latest filtered
known source, unchanged private source, and both circle-layer pairs. Delegated
layer handlers are registered once on the map rather than once per style. A
small non-opaque status appears during style loading.

The safe preference value (`aerial` or `topographic`) is stored under a
map-specific localStorage key. Unknown values or unavailable localStorage fall
back to Aerial. Production deployments must treat the Vite-prefixed key as
browser-visible, apply provider-side domain/usage controls where available,
retain LINZ attribution, and monitor provider limits.
