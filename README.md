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
```

Favourite POST and DELETE operations are idempotent. Favourite ownership always
comes from the JWT; the API never accepts another user’s ID.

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
an account.

Anonymous favourite IDs remain in localStorage. After login or registration,
valid anonymous favourites are sent to the authenticated API. Only successful
migrations are removed locally. Authenticated star/unstar actions update
optimistically and persist to PostgreSQL. Logging out returns the interface to
anonymous local favourites without deleting server favourites.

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
- User-created/private pins are not implemented.
- Prototype forecast values remain frontend demonstration data.
- Seed coordinates and the demo map provider require production review.

The recommended next milestone is authenticated, private-by-default
user-created surf spots with explicit ownership checks—without exposing those
records through the public spot endpoints.

See [docs/architecture.md](docs/architecture.md) for detailed boundaries.
