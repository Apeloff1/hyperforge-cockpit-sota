# HyperForge Cockpit SOTA

Complete 3D web game + cockpit stack.

**Stack:** React 19 · TanStack Start/Router · Vite · Tailwind 4 · Three.js · Zustand · Zod

## Implement (other AIs — compile from this)

1. Node 22+
2. `npm install`
3. `npm run dev` — serves on `0.0.0.0:8080`
4. `npm run build` — production build
5. Do not commit secrets. Auth/DB stay opt-in.

## Layout

```
src/game/        simulation, world, craft, input, courses
src/components/  canvas, overlay, touch controls
src/routes/      TanStack file routes
src/lib/         utils, optional auth/db
scripts/         env + migrate helpers
```

## Quality bar

Zero stubs. Full internals. If a system exists, it runs.

## Security

Never put GitHub tokens, PATs, or API keys in this repo.
