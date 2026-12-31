# Drone Rush

A drone store with ordering, payments, and an admin panel. [Live site](https://drone-rush-client.vercel.app)

| App | Stack |
|---|---|
| [`apps/web`](apps/web) | Next.js, React, TypeScript, Tailwind CSS, Radix UI |
| [`apps/server`](apps/server) | Express, TypeScript, MongoDB (Mongoose), SSLCommerz |

## Setup

Needs Node.js 22 or higher and pnpm.

```bash
pnpm install
pnpm dev
```

Each app reads its own `.env` file, in `apps/web` and `apps/server`. `apps/server/src/env.ts` lists the server's variables.

## Commands

Run these from the root. Add `--filter web` or `--filter server` to run one app.

| Command | What it does |
|---|---|
| `pnpm dev` | Start both apps |
| `pnpm build` | Build both apps |
| `pnpm lint` | Check both apps with Biome |
| `pnpm typecheck` | Typecheck both apps |
| `pnpm test:e2e` | Run the web app's Playwright tests |
