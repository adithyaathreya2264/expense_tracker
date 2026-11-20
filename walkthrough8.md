# Walkthrough: Personal Expense Tracker — Settings, Data Portability & Security

We have successfully constructed and validated the **System Settings Preferences** and **Data Portability Exporters** (CSV and JSON) for **AeroSpend**, connecting global currency and locale formatting preferences to the database.

## Project Structure Overview

The new and modified files in this phase are:

- [prisma/schema.prisma](file:///e:/Personal_Projects/personal-expense-tracker/prisma/schema.prisma): **[MODIFIED]** Extended `UserPreference` model to support `locale` and `defaultType` settings.
- [src/components/preferences-provider.tsx](file:///e:/Personal_Projects/personal-expense-tracker/src/components/preferences-provider.tsx): **[NEW]** Global clientside React Context storing and syncing active profile preferences across frontend visual components.
- [src/app/layout.tsx](file:///e:/Personal_Projects/personal-expense-tracker/src/app/layout.tsx): **[MODIFIED]** Integrated `PreferencesProvider` to wrap layout children, resolving default profile settings on page SSR loads.
- [src/components/ui/money-display.tsx](file:///e:/Personal_Projects/personal-expense-tracker/src/components/ui/money-display.tsx): **[MODIFIED]** Removed hardcoded USD formatting. Automatically translates database cents into regional visual representations based on the active currency and locale preferences.
- [src/lib/export-utils.ts](file:///e:/Personal_Projects/personal-expense-tracker/src/lib/export-utils.ts): **[NEW]** Conversion utility formatting transaction record lists to valid CSV formats and JSON texts, initiating browser down-triggers.
- [src/lib/actions/preferences.ts](file:///e:/Personal_Projects/preferences-provider.tsx): **[NEW]** Server Action updating User profile models (Name, Email) and UserPreferences (Currency, Locale, Theme, Default Type) inside database SQLite blocks.
- [src/app/settings/page.tsx](file:///e:/Personal_Projects/personal-expense-tracker/src/app/settings/page.tsx): **[MODIFIED]** Queried profile model records, defaulted locale/type fields on creation hooks, and forwarded values to the client view.
- [src/components/settings/settings-client.tsx](file:///e:/Personal_Projects/personal-expense-tracker/src/components/settings/settings-client.tsx): **[MODIFIED]** Implemented the preferences form (FullName, Email, Currency, Locale, Theme, Default Type) calling Server Actions, syncing contexts, and invoking `next-themes` toggles instantly.
- [src/components/transactions/transactions-client.tsx](file:///e:/Personal_Projects/personal-expense-tracker/src/components/transactions/transactions-client.tsx): **[MODIFIED]** Implemented the "Export" actions dropdown triggering CSV/JSON file generation for all transactions or the currently active search list.
- [src/__tests__/settings-export.test.ts](file:///e:/Personal_Projects/personal-expense-tracker/src/__tests__/settings-export.test.ts): **[NEW]** Test suite verifying currency localization outputs (rupee symbol formatting, JPY zero decimals rounding) and CSV strings conversion rules.

## Core Architectural & Functional Additions

### 1. Centralized, Decoupled Money Formatting
To comply with data decoupling standards and prevent layout shifts:
- We removed all hardcoded currency symbols (such as `$`) from frontends (e.g. budgets, goals, analytics charts, contribution heatmaps, transaction ledger columns).
- We updated `<MoneyDisplay />` to consume a global `PreferencesContext` and dynamically format values. It parses locale and currency selections (e.g. `INR` formats as `₹10,000.00`, `JPY` formats as `¥10,000` with 0 decimal segments, `EUR` uses standard European formatting, etc.).
- Centralized all page structures to output database cents to the frontend, permitting `MoneyDisplay` to carry out cent-division mathematically.

### 2. General Preferences & Profiles Management
Users can update their full visual profile layout. The Settings form updates:
- **Full Name / Email** (persisted in `User` model).
- **Default Currency** (INR, USD, EUR, GBP, JPY).
- **Regional Locale** (en-US, en-GB, ja-JP, en-IN, fr-FR).
- **App Visual Theme** (Light, Dark, System Theme - instantly updates stylesheets via `setTheme` hooks).
- **Default Transaction Type** (Pre-selects Expense or Income in forms).

### 3. Data Portability Exporters (CSV & JSON)
Added a dropdown to the transactions ledger, giving users complete control over data backups:
- **Export Filtered View**: Captures only the current query results (matching date limits, descriptions, or category filter selectors) and downloads them.
- **Export All Ledger**: Queries the entire transaction history from SQLite and generates backups.

## Quality & Verification Audits

All automated verification check scripts completed with zero warnings and zero errors:

1. **Unit & Integration Test Suites (`node:test`)**:
   - Running `financial.test.ts` passed successfully (5 tests, 0 failures).
   - Running `analytics.test.ts` passed successfully (5 tests, 0 failures).
   - Running `savings-recurring.test.ts` passed successfully (3 tests, 0 failures).
   - Running `settings-export.test.ts` passed successfully (2 tests, 0 failures), verifying localization symbols (INR, USD) and JPY decimal-less segments.
2. **Linting Check (`npm run lint`)**: Checked successfully with `0 errors` and `0 warnings`.
3. **TypeScript compiling check (`npx tsc --noEmit`)**: Dry-run compiler completed with `0 compile errors`.
4. **Next.js Production Build (`npm run build`)**: Compiled successfully using Turbopack, mapping all routes dynamically to server execution.

---

# Phase 8: Authentication & Security

We hardened AeroSpend with a complete, production-quality authentication and authorization system. All financial data is now user-scoped and protected against IDOR vulnerabilities.

## New & Modified Files

| File | Status | Purpose |
|------|--------|---------|
| [prisma/schema.prisma](file:///e:/Personal_Projects/personal-expense-tracker/prisma/schema.prisma) | Modified | Added `passwordHash` field to `User` and new `Session` model |
| [src/lib/auth-crypto.ts](file:///e:/Personal_Projects/personal-expense-tracker/src/lib/auth-crypto.ts) | New | Salted PBKDF2 password hashing & constant-time comparison |
| [src/lib/auth-session.ts](file:///e:/Personal_Projects/personal-expense-tracker/src/lib/auth-session.ts) | New | HMAC-SHA256 signed session tokens, cookie set/get/delete helpers, `getSessionUser()` |
| [src/lib/actions/auth.ts](file:///e:/Personal_Projects/personal-expense-tracker/src/lib/actions/auth.ts) | New | `registerAction`, `loginAction`, `logoutAction` server actions |
| [src/app/login/page.tsx](file:///e:/Personal_Projects/personal-expense-tracker/src/app/login/page.tsx) | New | Sign-in route (redirects authenticated users to `/`) |
| [src/app/signup/page.tsx](file:///e:/Personal_Projects/personal-expense-tracker/src/app/signup/page.tsx) | New | Registration route |
| [src/components/auth/login-client.tsx](file:///e:/Personal_Projects/personal-expense-tracker/src/components/auth/login-client.tsx) | New | Animated sign-in form with validation and error feedback |
| [src/components/auth/signup-client.tsx](file:///e:/Personal_Projects/personal-expense-tracker/src/components/auth/signup-client.tsx) | New | Animated sign-up form with name, email, and password fields |
| [src/proxy.ts](file:///e:/Personal_Projects/personal-expense-tracker/src/proxy.ts) | New | Next.js 16 `proxy` route guard — validates session cookies for all protected paths |
| [src/components/preferences-provider.tsx](file:///e:/Personal_Projects/personal-expense-tracker/src/components/preferences-provider.tsx) | Modified | Extended `Preferences` type to include `user` (id, email, name) |
| [src/app/layout.tsx](file:///e:/Personal_Projects/personal-expense-tracker/src/app/layout.tsx) | Modified | Reads active session user, passes `user` object to `PreferencesProvider` |
| [src/app/settings/page.tsx](file:///e:/Personal_Projects/personal-expense-tracker/src/app/settings/page.tsx) | Modified | Replaced `DEFAULT_USER_ID` with `getSessionUser()`, redirect to `/login` if unauthenticated |
| [src/app/page.tsx](file:///e:/Personal_Projects/personal-expense-tracker/src/app/page.tsx) | Modified | Dashboard queries scoped to session `userId` |
| [src/app/transactions/page.tsx](file:///e:/Personal_Projects/personal-expense-tracker/src/app/transactions/page.tsx) | Modified | Transaction ledger scoped to session `userId` |
| [src/app/budgets/page.tsx](file:///e:/Personal_Projects/personal-expense-tracker/src/app/budgets/page.tsx) | Modified | Budget queries scoped to session `userId` |
| [src/app/analytics/page.tsx](file:///e:/Personal_Projects/personal-expense-tracker/src/app/analytics/page.tsx) | Modified | Analytics calculations scoped to session `userId` |
| [src/app/goals/page.tsx](file:///e:/Personal_Projects/personal-expense-tracker/src/app/goals/page.tsx) | Modified | Goals tracker scoped to session `userId` |
| [src/components/layout/sidebar.tsx](file:///e:/Personal_Projects/personal-expense-tracker/src/components/layout/sidebar.tsx) | Modified | Displays live session user name/email/initials; Sign Out button via `logoutAction` |
| [src/components/layout/mobile-nav.tsx](file:///e:/Personal_Projects/personal-expense-tracker/src/components/layout/mobile-nav.tsx) | Modified | Same dynamic user info + mobile Sign Out button |
| [src/components/layout/header.tsx](file:///e:/Personal_Projects/personal-expense-tracker/src/components/layout/header.tsx) | Modified | Profile avatar renders initials from session user |
| [src/__tests__/auth-security.test.ts](file:///e:/Personal_Projects/personal-expense-tracker/src/__tests__/auth-security.test.ts) | New | Tests: password hash/verify, valid token verification, tampered-signature rejection, expired-token rejection |

## Security Architecture

### Authentication Flow
1. **Registration**: User POSTs `name + email + password` → `registerAction` hashes password with PBKDF2 + random salt → creates `User` + default categories + `UserPreference` + signs a session cookie.
2. **Login**: `loginAction` looks up user by email, runs constant-time `verifyPassword`, issues a signed `session-token` `HttpOnly` cookie (7-day TTL).
3. **Logout**: `logoutAction` deletes the session row and clears the cookie.
4. **Route Protection**: `src/proxy.ts` intercepts every non-static request, validates the HMAC-SHA256 signature on the session cookie without hitting the database (Edge-safe), and redirects unauthenticated users to `/login`.

### Anti-IDOR Enforcement (Server-Side)
Every server action and page no longer accepts a `userId` parameter from the client. Instead:
- `getSessionUser()` is called first — if it returns `null`, the request is rejected or redirected.
- All Prisma queries (`findMany`, `findFirst`, `update`, `delete`) include `where: { userId }` using the resolved session value.
- A user can never access another user's transactions, budgets, goals, recurring templates, categories, or preferences.

### Cryptographic Primitives
- **Password hashing**: PBKDF2-SHA256 with 100,000 iterations and a 16-byte random hex salt. Stored as `salt:hash`.
- **Session tokens**: Payload = `base64(JSON{ userId, expiresAt })`. Signature = HMAC-SHA256 over the payload using a 32+ byte secret. Token = `payload.sigHex`.
- **Tamper detection**: Any modification to the payload invalidates the hex signature — verified before the session is trusted.

## Quality Verification Results

| Check | Result |
|-------|--------|
| Auth security tests (`auth-security.test.ts`) | ✅ 2/2 pass |
| All test suites combined (17 tests) | ✅ 17/17 pass |
| ESLint (`npm run lint`) | ✅ 0 errors, 0 warnings |
| TypeScript (`npx tsc --noEmit`) | ✅ 0 type errors |
| Production build (`npm run build`) | ✅ Clean — 0 errors, 0 warnings |
