# Walkthrough: Personal Expense Tracker Settings & Data Portability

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
