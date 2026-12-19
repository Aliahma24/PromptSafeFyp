# PromptSafe Frontend

React 18, Vite, TypeScript strict mode, Tailwind CSS 3 and React Router 6 implementation of the supplied single-file prototype.

## Run locally

```sh
npm install
npm run dev
```

Copy `.env.example` to `.env`. `VITE_USE_MOCKS=true` runs the dashboard from the shared in-memory mock database. Set it to `false` to select HTTP mode once the backend endpoints are finalized.

Scripts: `npm run dev`, `npm run build`, `npm run preview`, `npm run typecheck`, `npm run lint`, `npm test`.

## Structure and import rules

Screens are under `src/features/*/view`, their state and actions are in `viewmodel`, and domain/repository code is in `model`. Views receive domain data and handlers and do not call repositories. Cross-feature mock updates publish on `src/core/realtime/liveEventBus.ts`. Theme tokens and motion are under `src/theme`. `@/` resolves to `src/`.

## Assumptions

- The supplied prototype's visible labels, timings, palette, initial records and interaction flow are authoritative. Fixed seed dates use 15 December 2026, matching the supplied environment date context.
- Proposed API endpoint contracts are placeholders until the backend schema is finalized; mock mode is the supported complete demo path.
- The prototype's local code-lens colors are kept in the theme rendering implementation, and the canvas pauses to a static frame for reduced-motion users.
