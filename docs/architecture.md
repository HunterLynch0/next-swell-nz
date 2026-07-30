# Breakline NZ architecture

## Public spot boundary

PostgreSQL remains the source of truth for known spot identity and location.
Flyway owns schema evolution, while Hibernate only validates mappings. Public
`GET /api/spots` and `GET /api/spots/{id}` remain available without login and
only expose public records.

The frontend obtains spots with TanStack Query and passes them through the
existing sidebar, selection, details, and MapLibre marker boundaries. Temporary
forecast conditions remain frontend-only and keyed by stable slug.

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
responsive layout, prototype details, and backend health remain intact.

Authenticated private spots use a separate TanStack Query key and a distinct
**My Spots** section. They are combined with public spots only at the map display
boundary. MapLibre itself remains a single long-lived instance; private marker
changes and temporary placement markers are attached and cleaned up through
effects without reconstructing the map.

The placement workflow stores its temporary location only in React state. A
successful create refreshes the authenticated query, selects the server
response, and flies to it. Failed requests retain the form and pending marker.
Cancel, Escape, and logout remove placement state. Logging out also removes
private records from the displayed spot set immediately, even if their
authenticated query remains cached. Private spots are not sent through the
favourite hook and are never stored in localStorage.
