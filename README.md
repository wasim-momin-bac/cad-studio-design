# Cloud CAD Platform (Onshape/Fusion-style)

Production-oriented modular scaffold for a cloud CAD web platform with auth, project management, parametric modeling, assemblies, simulations, CAM, and collaboration foundations.

## Stack

- Next.js App Router + TypeScript + Tailwind CSS
- Three.js + React Three Fiber
- Supabase (PostgreSQL, Auth, Realtime, Storage)
- Zustand state management
- cannon-es motion/assembly physics
- Yjs CRDT primitives for collaborative editing
- Web Workers for heavy calculations
- WebSocket gateway (ws)
- Docker + docker-compose deployment

## Key Modules

- Authentication: email/password + OAuth wiring (`/auth/login`, `/auth/signup`)
- RBAC: `admin`, `engineer`, `viewer` with permission checks
- Projects: tasks, milestones, comments, activity logs, memberships
- Parametric CAD engine: sketches + feature graph + parameter rebuild
- Assembly design: part insertion, constraints, physics simulation
- Simulation: structural/thermal/modal/motion placeholders with worker hooks
- CAM: G-code generation for milling/turning/3D printing
- Drawings: SVG/PDF generation routes already wired
- CRDT collaboration primitives + WebSocket ticket route
- Cost estimation, sheet metal, standard parts, mesh modeling, print prep foundations

## API Endpoints

- `GET/POST /api/projects`
- `GET/POST /api/models`
- `GET/POST /api/materials`
- `GET/POST /api/simulations`
- `GET/POST /api/toolpaths`
- `GET/POST /api/assemblies`
- `GET/POST /api/constraints`
- `GET/POST /api/tasks`
- `GET/POST /api/milestones`
- `GET/POST /api/comments`
- `GET /api/auth/me`
- `GET /api/realtime/ws-ticket`

All protected endpoints require `Authorization: Bearer <supabase_access_token>`.

## Pages

- `/dashboard`
- `/projects`
- `/project/[id]`
- `/editor`
- `/assembly`
- `/simulation`
- `/cam`
- `/settings`

## Setup

1. Install dependencies:

```bash
npm install
```

2. Configure environment variables:

```bash
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
NEXT_PUBLIC_WS_URL=ws://localhost:4001
WS_PORT=4001
```

3. Apply Supabase schema and seed:
- Run `supabase/schema.sql`
- Run `supabase/seed.sql`

4. Run app:

```bash
npm run dev
```

5. Run WS gateway (optional local collaboration relay):

```bash
npm run ws:dev
```

## Docker

```bash
docker compose up --build
```

- Web app: `http://localhost:3000`
- WS gateway: `ws://localhost:4001`

## Folder Structure

See [docs/FOLDER_STRUCTURE.md](docs/FOLDER_STRUCTURE.md).
