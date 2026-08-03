# Next Swell NZ

Next Swell NZ is a map-first surf forecast application for Aotearoa. Explore
known surf spots, view live swell and wind forecasts, save favourites, and
manage private locations from one interactive map. PostgreSQL stores the
application data, while Spring Boot, React, TanStack Query, and MapLibre power
the API and map-first interface.

Find your next window.

Some internal package, database, JWT issuer, and browser storage identifiers
retain the previous technical name for backwards compatibility.

## Prerequisites

- Node.js 20.19+ or 22.12+
- npm
- Java 21
- PostgreSQL

## Environment

Create a local environment file:

```sh
cp .env.example .env
```

Required values:

```dotenv
DB_URL=jdbc:postgresql://localhost:5432/breakline_nz
DB_USERNAME=breakline
DB_PASSWORD=replace-with-a-local-development-password
JWT_SECRET=replace-with-at-least-32-random-characters
VITE_API_BASE_URL=http://localhost:8080
```

Generate a suitable JWT secret with:

```sh
openssl rand -base64 32
```

`DB_*` and `JWT_SECRET` are backend-only. Never prefix secrets with `VITE_`,
because Vite-prefixed values are exposed to browser code. The backend fails at
startup if `JWT_SECRET` is absent or shorter than 32 bytes.

Configure the browser basemap separately:

```sh
cp frontend/.env.example frontend/.env.local
```

Set `VITE_LINZ_BASEMAPS_API_KEY` in `frontend/.env.local` to a LINZ Basemaps
API key. Obtain a development key from
[LINZ Basemaps](https://basemaps.linz.govt.nz/). Vite exposes every `VITE_`
value to browser code, so this is a client-side provider credential rather than
a secret; restrict its allowed domains and usage in LINZ when those controls
are available. Restart the Vite server after changing the file.

## Database and migrations

Example local database creation:

```sh
createuser --pwprompt breakline
createdb --owner=breakline breakline_nz
```

Flyway owns all schema creation:

- `V1` creates `surf_spot`.
- `V2` seeds ten public known spots.
- `V3` creates `app_user`.
- `V4` creates `user_favourite`.
- `V5` adds private spot ownership, update timestamps, ownership/privacy
  constraints, and cascading user deletion.
- `V6` adds nullable known-spot metadata and forecast-coordinate fields, then
  imports the curated starter dataset with conflict-safe inserts.

Hibernate remains configured with `ddl-auto=validate`; it never creates or
updates the schema.

### Known-spot starter dataset

The reviewed source file is
`backend/src/main/resources/data/nz-known-surf-spots.csv`. It contains 100
starter records for publicly documented New Zealand surf breaks. Its fields
are:

| Field | Meaning |
| --- | --- |
| `name` | Display name |
| `slug` | Stable unique import key |
| `region` | Broad New Zealand region |
| `subregion` | Optional local area |
| `break_type` | `BEACH`, `POINT`, `REEF`, `RIVER_MOUTH`, or `OTHER` |
| `latitude`, `longitude` | Approximate marker coordinate |
| `forecast_latitude`, `forecast_longitude` | Optional complete forecast-coordinate pair |
| `public_access` | Import classification; every supplied row is `true` |
| `source_name`, `source_reference` | Internal provenance metadata, not returned by the public API |

The CSV is a reviewed input artifact, not a startup data source. During
development it was parsed as UTF-8 and all headers, required values, slugs,
coordinate ranges, booleans, break types, and forecast-coordinate pairs were
validated. The resulting `V6__import_known_surf_spots.sql` contains explicit
inserts. Each row is stored as ownerless `KNOWN`/`PUBLIC`; the existing
type/visibility/ownership constraint is the public-access boundary, so there is
no redundant `public_access` database column.

Slugs must remain stable and unique. `ON CONFLICT (slug) DO NOTHING` preserves
an existing row and its ID rather than overwriting it. Six CSV slugs already
exist in `V2` (`lyall-bay`, `manu-bay`, `muriwai`, `new-brighton`, `piha`, and
`st-clair`), so a database with V2 receives 94 new rows and retains those six
existing records unchanged. Flyway can therefore apply V6 without deleting
private spots, favourites, owners, or sequence state.

To run the migration locally, start the backend normally:

```sh
cd backend
set -a
source ../.env
set +a
./gradlew bootRun
```

Then verify the public result:

```sh
curl http://localhost:8080/api/spots

psql "$DB_URL" -c "
  SELECT count(*)
  FROM surf_spot
  WHERE spot_type = 'KNOWN' AND visibility = 'PUBLIC';
"
```

JDBC-formatted `DB_URL` values may need to be converted to a normal PostgreSQL
connection URL when using `psql`.

Applied migrations are immutable. To correct an approximate coordinate after
review, create a later versioned migration (for example V7); never edit V6:

```sql
UPDATE surf_spot
SET latitude = ...,
    longitude = ...
WHERE slug = 'example-slug';
```

Later CSV edits are not imported automatically.

This dataset is a starter collection, not a complete directory. Marker
coordinates are approximate, and inclusion does not guarantee public road or
land access. Respect private property, local rules, rāhui, and closures. The
map and forecast are not substitutes for marine-safety judgement.

## Start the backend

```sh
cd backend
set -a
source ../.env
set +a
./gradlew bootRun
```

The backend runs at <http://localhost:8080>.

Public API examples:

```sh
curl http://localhost:8080/api/health
curl http://localhost:8080/api/spots
curl http://localhost:8080/api/spots/1
curl http://localhost:8080/api/spots/1/forecast
```

Register:

```sh
curl -X POST http://localhost:8080/api/auth/register \
  -H 'Content-Type: application/json' \
  -d '{
    "email": "surfer@example.com",
    "password": "secure-password",
    "displayName": "Hunter"
  }'
```

Log in:

```sh
curl -X POST http://localhost:8080/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{
    "email": "surfer@example.com",
    "password": "secure-password"
  }'
```

Copy `accessToken` from either response:

```sh
export ACCESS_TOKEN='returned-token'

curl http://localhost:8080/api/auth/me \
  -H "Authorization: Bearer $ACCESS_TOKEN"

curl http://localhost:8080/api/users/me/favourites \
  -H "Authorization: Bearer $ACCESS_TOKEN"

curl -X POST http://localhost:8080/api/users/me/favourites/3 \
  -H "Authorization: Bearer $ACCESS_TOKEN"

curl -X DELETE http://localhost:8080/api/users/me/favourites/3 \
  -H "Authorization: Bearer $ACCESS_TOKEN"

curl http://localhost:8080/api/users/me/spots \
  -H "Authorization: Bearer $ACCESS_TOKEN"

curl -X POST http://localhost:8080/api/users/me/spots \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{
    "name": "My local break",
    "region": "West Coast",
    "latitude": -41.2,
    "longitude": 172.5
  }'

curl http://localhost:8080/api/users/me/spots/14/forecast \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

Favourite POST and DELETE operations are idempotent. Favourite ownership always
comes from the JWT; the API never accepts another user’s ID.

Private spot list, detail, create, update, and delete operations are all scoped
to the JWT subject. Requests for missing spots and spots owned by another user
both return 404. The API forces user-created spots to `USER_CREATED` and
`PRIVATE`; clients cannot choose ownership or visibility.

## Start the frontend

```sh
cd frontend
set -a
source ../.env
set +a
npm install
npm run dev
```

The frontend runs at <http://localhost:5173>. The map remains available without
an account. Aerial is the default LINZ basemap, with Topographic available from
the compact selector over the map. The selected mode is stored locally; missing
or invalid stored values safely fall back to Aerial. LINZ attribution remains
visible in the MapLibre attribution control.

Aerial imagery is historical source photography, not a real-time view.
Capture dates and update cadence vary by location.

Anonymous favourite IDs remain in localStorage. After login or registration,
valid anonymous favourites are sent to the authenticated API. Only successful
migrations are removed locally. Authenticated star/unstar actions update
optimistically and persist to PostgreSQL. Logging out returns the interface to
anonymous local favourites without deleting server favourites.

Signed-in users also have a separate **My Spots** section. **Add private spot**
starts map placement mode; a map click creates a temporary marker and opens the
name/location form. Saved private markers use distinct styling and support
owner-only editing and explicit-confirmation deletion. Escape, cancel, and
logout remove temporary placement state. Private spot records are never written
to localStorage and cannot be favourited.

### Find known surf spots

The **Known Spots** section filters the already-loaded public collection in the
browser. Search is case-, whitespace-, partial-, and diacritic-insensitive and
matches spot name, region, and subregion (plus slug internally). The compact
region select is derived from public spot data: blank values are omitted,
case-insensitive duplicates are collapsed, and the original cleaned labels are
sorted alphabetically. Search and region filters combine, the matching count is
announced, and clearing filters immediately restores every public known spot.

Only matching known spots are written to the public MapLibre GeoJSON source.
Private markers use a separate source and remain available through **My Spots**;
they are not included in the result count and the public region filter never
changes the private query. Selecting a result uses the existing details,
favourite, forecast, and fly-to flows. If filters hide the selected public spot,
its selection closes; a selected private spot remains selected.

**Show results on map** is intentionally explicit, so typing never repeatedly
moves the camera. One match flies to a close surf-spot view; multiple matches
use responsive `fitBounds` padding and a safe maximum zoom. Switching between
Aerial and Topographic restores the latest filtered public source and the
unchanged private source after `style.load` without recreating the map.

This client-side approach keeps interaction immediate for the current starter
dataset and issues no search request per keystroke. If the catalogue grows far
beyond a few hundred spots, the natural next step is a server-side search API
with indexed fields and pagination while preserving this UI contract.

## Live forecast architecture

React requests a forecast only after a spot is selected. Public known spots use:

```text
GET /api/spots/{spotId}/forecast
```

Owned private spots use the JWT-protected path:

```text
GET /api/users/me/spots/{spotId}/forecast
```

The public path resolves only `KNOWN/PUBLIC` records. The private path derives
the owner from the JWT and returns the same 404 for missing and non-owned
records. Coordinates always come from the authorized database spot; the browser
cannot submit arbitrary provider coordinates. When both optional forecast
coordinates are stored they are used together for the provider/cache lookup.
Otherwise the complete marker latitude/longitude pair is used. One forecast
coordinate is never combined with one marker coordinate.

The backend uses Spring Boot's configured imperative `RestClient.Builder` to
call:

- Open-Meteo Marine API for `wave_height`, `wave_direction`, `wave_period`,
  `swell_wave_height`, `swell_wave_direction`, `swell_wave_period`,
  `swell_wave_peak_period`, `secondary_swell_wave_height`,
  `secondary_swell_wave_direction`, `secondary_swell_wave_period`, and
  `sea_surface_temperature`, using a sea grid cell.
- Open-Meteo Weather Forecast API for `wind_speed_10m`,
  `wind_direction_10m`, `wind_gusts_10m`, and `weather_code`, using the nearest
  grid cell and knots for wind speed.

Both calls request seven days in `Pacific/Auckland`. Open-Meteo's local hourly
strings are parsed as `LocalDateTime`, combined with the timezone returned by
each provider through `ZoneId`, converted to instants, and merged by timestamp.
The normalized API returns explicit New Zealand UTC offsets and the actual
marine and weather grid coordinates.

Successful provider-derived coordinate forecasts are cached in memory with
Caffeine for 30 minutes, up to 1,000 entries. Cache keys round latitude and
longitude to three decimal places using locale-independent formatting. Access
checks and spot metadata are outside the cache, failures are not cached, and no
forecast data is persisted to PostgreSQL.

Optional provider overrides are available without adding secrets:

```properties
FORECAST_MARINE_BASE_URL=https://marine-api.open-meteo.com/v1/marine
FORECAST_WEATHER_BASE_URL=https://api.open-meteo.com/v1/forecast
```

The selected-spot panel now turns the normalized hourly response into a compact
seven-day view. It selects the nearest upcoming timestamp (or the latest
available hour), labels that time explicitly, and keeps primary swell, total
wave, optional secondary swell, wind, gusts, and sea temperature distinct.
Available local forecast dates become keyboard-accessible day tabs; fewer than
seven days are handled without placeholders.

The active day renders two responsive SVG charts: total/primary/secondary wave
height in metres, and sustained/gust wind speed in knots. Both axes start at
zero, every hourly value remains in the series, missing provider values render
as gaps, and line patterns plus markers distinguish series beyond colour. A
compact hourly list beneath the charts provides the exact selected-day values,
periods, and “coming from” directions without creating a second vertical scroll
area. Missing individual values display `—`; genuine provider zeroes remain
zero.

The panel uses one bounded scrollbar on desktop and mobile, horizontally
scrollable day navigation on narrow screens, fluid-width charts, and reachable
hourly rows. Loading, API failure with Retry, and successful empty-response
states remain distinct, and switching spots never displays the previous spot's
forecast.

Forecast data is provided by [Open-Meteo](https://open-meteo.com/). Model grid
coordinates may differ from a selected spot, and model forecasts must not be
the sole basis for marine safety decisions. Review Open-Meteo licensing,
attribution, and usage limits before production use.

## Verification

```sh
cd frontend
npm run lint
npm test
npm run build

cd ../backend
./gradlew test
./gradlew build
```

Automated tests mock persistence and HTTP where appropriate and do not require
the developer’s PostgreSQL instance.

## Security and milestone limitations

- Passwords are BCrypt hashes and never returned.
- Email addresses are trimmed and normalized to lowercase.
- JWTs use HS256 and expire after one hour.
- The MVP stores the access token in one isolated localStorage utility. This is
  vulnerable to token theft if an XSS vulnerability exists and requires a
  production security review; hardened browser token/session handling is a
  later milestone.
- There is no refresh token, password reset, email verification, account
  revocation interface, rate limiting, MFA, or social login.
- User-created pins are private to their owner; sharing and public promotion are
  not implemented.
- There is no tide integration, calculated surf rating, best-window logic, or
  AI forecast summary.
- Forecasts are not persisted and are fetched on demand behind a short-lived
  in-memory cache.
- Starter known-spot coordinates require production review through later
  versioned correction migrations.
- Production use of LINZ Basemaps requires an appropriate API key policy,
  domain restrictions where available, attribution compliance, and monitoring
  against the provider's usage limits.
- Production use of Open-Meteo requires a licensing, attribution, availability,
  rate-limit, and usage-policy review.

The recommended next milestone is deterministic, testable surf-rating logic
built from the normalized forecast response. Tide integration and AI
explanations should remain separate later milestones.

See [docs/architecture.md](docs/architecture.md) for detailed boundaries.
