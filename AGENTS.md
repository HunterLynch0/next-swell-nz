# Next Swell NZ

Next Swell NZ is a map-first New Zealand surf forecasting web application.

## Technology

- Frontend: React, TypeScript and Vite
- Map: MapLibre GL JS
- Data fetching: TanStack Query
- Styling: Tailwind CSS
- Backend: Spring Boot, Java 21 and Gradle
- Testing: Vitest, React Testing Library and JUnit 5

## Repository structure

- `frontend/` contains the React application
- `backend/` contains the Spring Boot API
- `docs/` contains project documentation

## Development rules

- Inspect existing code before making changes.
- Explain the implementation plan before editing.
- Work only on the requested milestone.
- Do not make unrelated changes.
- Do not add dependencies without a clear reason.
- Never commit passwords, tokens or API keys.
- Do not use `any` in TypeScript.
- Use DTOs rather than returning database entities from controllers.
- Keep Spring controllers thin.
- Put business logic in services.
- Use the browser Fetch API rather than Axios unless Axios becomes necessary.
- Add tests for meaningful behaviour.
- Run builds, tests and linting after changes.
- Report changed files and any remaining manual tests.

## Product rules

- User-created surf spots must be private by default.
- External APIs must only be called from the backend.
- Surf ratings must be deterministic and testable.
- AI may explain a calculated rating but must not replace it.
- The map must remain the main visual element.
- Do not publicly expose private or user-created surf spots.

## Not part of the first milestone

Do not add these unless explicitly requested:

- Authentication
- PostgreSQL
- Spring Data JPA
- Flyway
- Spring Security
- OpenAI API integration
- Marine forecast APIs
- Tide APIs
- Payments
- Production deployment
