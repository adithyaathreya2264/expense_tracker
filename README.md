# Personal Expense Tracker

A full-stack personal finance dashboard built with Next.js, React, Prisma, and SQLite. The app supports authenticated expense tracking, category budgets, savings goals, recurring transactions, analytics, preferences, and transaction export.

## Stack

- Next.js 16 App Router
- React 19
- TypeScript 5
- Prisma ORM 6
- SQLite
- Tailwind CSS 4
- Framer Motion
- Zod
- Node.js built-in test runner with `tsx`

## Architecture

- `src/app/`: App Router pages for dashboard, transactions, budgets, analytics, goals, settings, login, and signup.
- `src/components/`: Client UI for charts, forms, layout, modals, toasts, and feature-specific screens.
- `src/lib/actions/`: Server Actions for auth, transactions, budgets, goals, recurring transactions, and preferences.
- `src/lib/`: Shared domain logic, Prisma client setup, auth helpers, analytics utilities, export helpers, motion presets, and Zod schemas.
- `src/proxy.ts`: Route protection layer that redirects unauthenticated users away from protected pages.
- `prisma/`: Prisma schema, migrations, and seed script.

### Request Flow

1. The proxy checks the signed `session-token` cookie before protected routes render.
2. Server pages in `src/app/` load the authenticated user and fetch data with Prisma.
3. Interactive client components submit mutations through Server Actions in `src/lib/actions/`.
4. Shared calculation helpers in `src/lib/domain-utils.ts` and `src/lib/analytics-utils.ts` keep financial logic centralized.

## Setup

### Prerequisites

- Node.js 20+
- npm

### Install

```bash
npm install
```

### Initialize Prisma Client

```bash
npx prisma generate
```

### Start Development Server

```bash
npm run dev
```

The app runs on `http://localhost:3001`.

## Environment Variables

This project currently requires only one app-level environment variable:

```env
SESSION_SECRET=replace-with-a-long-random-secret-at-least-32-bytes
```

Notes:

- `SESSION_SECRET` is strongly recommended for all environments. If omitted, the app falls back to a hard-coded development secret in `src/lib/auth-session.ts`, which is not appropriate for production.
- `NODE_ENV` is used implicitly by Next.js and Prisma. You normally do not need to set it manually.
- The database path is currently hard-coded in [prisma/schema.prisma](/E:/Personal_Projects/personal-expense-tracker/prisma/schema.prisma:1) as `file:./dev.db`, so there is no `DATABASE_URL` env var in the current implementation.

## Database Setup

The app uses Prisma with a local SQLite database stored at `prisma/dev.db`.

For a fresh local setup:

```bash
npx prisma migrate dev
npx prisma db seed
```

This will:

- create the SQLite database if it does not exist
- apply all existing migrations
- populate sample user, categories, transactions, budgets, goals, tags, and recurring templates

## Migrations

Create and apply a new development migration:

```bash
npx prisma migrate dev --name your_migration_name
```

Check migration status:

```bash
npx prisma migrate status
```

Apply committed migrations in production:

```bash
npx prisma migrate deploy
```

## Seed Commands

Run the configured Prisma seed script:

```bash
npx prisma db seed
```

The seed script lives at [prisma/seed.ts](/E:/Personal_Projects/personal-expense-tracker/prisma/seed.ts:1).

## Development Commands

Start the dev server:

```bash
npm run dev
```

Run ESLint:

```bash
npm run lint
```

Run a standalone TypeScript check:

```bash
npx tsc --noEmit
```

## Testing

The repository uses Node.js's built-in test runner with TypeScript loaded through `tsx`.

Run all tests:

```bash
node --import tsx --test src/__tests__/*.test.ts
```

Current test coverage includes:

- analytics calculations
- financial calculation helpers
- recurring transaction generation logic
- session signing and password hashing
- export formatting behavior

## Production Build

Create a production build:

```bash
npm run build
```

Start the production server:

```bash
npm run start
```

Build note:

- In this environment, `npm run build` currently fails because `next/font/google` in [src/app/layout.tsx](/E:/Personal_Projects/personal-expense-tracker/src/app/layout.tsx:1) tries to fetch `Geist` and `Geist Mono` from Google Fonts during the build. In a network-restricted environment, those requests fail unless the fonts are vendored locally or replaced.
