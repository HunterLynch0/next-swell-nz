# Next Swell NZ frontend

The React, TypeScript, Vite, TanStack Query, Tailwind CSS, and MapLibre client
for Next Swell NZ. It provides the map-first interface for exploring Aotearoa
surf spots, comparing live swell and wind forecasts, saving favourites, and
managing private locations.

## Local development

Copy `.env.example` to `.env.local`, add a LINZ Basemaps API key, and use:

```sh
npm install
npm run dev
```

The frontend runs at <http://localhost:5173> and expects the API at the
configured `VITE_API_BASE_URL` (by default <http://localhost:8080>).

## Verification

```sh
npm run lint
npm test
npm run build
```
