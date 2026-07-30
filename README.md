# Breakline NZ

Breakline NZ is a map-first New Zealand surf application. PostgreSQL stores
public known spots, user accounts, and authenticated favourites. Spring Boot
provides a JWT-secured API; React, TanStack Query, and MapLibre provide the
map-first interface.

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

Hibernate remains configured with `ddl-auto=validate`; it never creates or
updates the schema.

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
- Prototype forecast values remain frontend demonstration data.
- Seed coordinates require production review.
- Production use of LINZ Basemaps requires an appropriate API key policy,
  domain restrictions where available, attribution compliance, and monitoring
  against the provider's usage limits.

The recommended next milestone is authenticated, private-by-default
user-created surf spots with explicit ownership checks—without exposing those
records through the public spot endpoints.

See [docs/architecture.md](docs/architecture.md) for detailed boundaries.
