# Ticket: Milestone 1A-1 Pure Domain Engine Delivery

FINDING (file): src/core/domain/types.ts
FINDING (file): src/core/domain/validator.ts
FINDING (file): src/core/domain/calculator.ts
FINDING (file): src/core/domain/validator.test.ts
FINDING (file): src/core/domain/calculator.test.ts

---

## 1. Objective and Context

Implement the pure TypeScript domain engine for **Kasya** (a daily spending runway planner for Filipino college students). This ticket delivers the complete domain layer across five target files, implementing all eight approved product decisions (`docs/product-decisions.md`) and satisfying the functional contracts, validation boundaries, and test matrices specified in `docs/milestone-1a-brief.md`.

All calculations operate strictly in integer centavos (PHP ₱1.00 = 100 centavos) and deterministic local civil calendar dates (`YYYY-MM-DD`).

---

## 2. Hard Boundaries and Scope Restrictions

### Target Files (Strict Whitelist)
Only the five declared `FINDING (file):` targets may be created or modified:
1. `src/core/domain/types.ts` (Existing placeholder file to be populated with domain contracts)
2. `src/core/domain/validator.ts` (New file: Zod schemas for public domain boundaries)
3. `src/core/domain/calculator.ts` (New file: Pure deterministic arithmetic and projection engine)
4. `src/core/domain/validator.test.ts` (New file: Vitest boundary validation test suite)
5. `src/core/domain/calculator.test.ts` (New file: Vitest calculation unit test suite)

### Prohibited Modifications and Actions
- **No Manifest or Lockfile Modifications:** Do not modify `package.json` or `package-lock.json`.
- **No Package Changes:** Do not install, update, or remove any npm packages.
- **No Configuration Modifications:** Do not modify `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `vitest.config.ts`, or `.gitignore`.
- **No Application Shell Modifications:** Do not create or modify files in `src/app/**`.
- **No Documentation or LASDK Modifications:** Do not modify `README.md`, `docs/**`, or `.lasdk/**`.
- **No External or Persistence Systems:** Do not introduce SQLite, Drizzle ORM, database drivers, filesystem persistence, authentication, cloud SDKs, UI libraries, or network calls.

---

## 3. Dependency and Import Rules

1. `src/core/domain/types.ts`:
   - Zero imports from React, Next.js, browser globals, database drivers, ORMs, or third-party runtime libraries.
   - Pure TypeScript type declarations, interfaces, and aliases only.
2. `src/core/domain/calculator.ts`:
   - Zero imports from React, Next.js, browser globals, database drivers, ORMs, or third-party runtime libraries.
   - May import local domain types and interfaces from `./types`.
   - Pure mathematical functions, deterministic civil-date integer arithmetic, and in-memory aggregation helpers only.
3. `src/core/domain/validator.ts`:
   - May import `z` from `zod`.
   - May import local domain types from `./types`.
   - Must export all Zod schemas and validation helper functions required by the test suite and calculation boundary. Do not encapsulate validation inside untestable internal functions.
   - Zero imports from React, Next.js, database drivers, ORMs, or network modules.
4. `src/core/domain/validator.test.ts` & `src/core/domain/calculator.test.ts`:
   - May import test utilities from `vitest` (`describe`, `it`, `expect`, etc.).
   - May import local modules from any of `./types`, `./validator`, and `./calculator`.

---

## 4. Monetary and Civil-Date Principles

1. **Integer Centavos Representation (`Centavos`):**
   - The `Centavos` type represents integer centavo values (PHP ₱1.00 = 100 centavos).
   - Some derived values—such as `rawNetCentavos` and `discretionaryOperatingPoolCentavos`—may be negative when funds are depleted.
   - `Centavos` must not be typed in a manner that prohibits signed negative derived values (e.g., must allow signed integers).
   - Enforcement of user-entered non-negative values (>= 0) belongs strictly at the public Zod boundary (`validator.ts`), not via restrictive type brandings that break negative arithmetic.
2. **Deterministic Civil-Date Integer Arithmetic:**
   - Calendar date functions must operate strictly on integer year, month, and day components parsed from validated `YYYY-MM-DD` strings.
   - Functions must compute stable calendar-day ordinals using pure integer arithmetic (e.g., days from a fixed epoch).
   - Functions must **not** call `Date.now()`, construct `Date` objects (`new Date()`), parse strings via `Date.parse()`, perform millisecond timestamp subtractions, or depend on machine timezone offsets.
   - Current calendar date must always be passed explicitly as a parameter (`currentDate: string`).
3. **Monetary Boundary & Clamping Rules:**
   - User-entered values (expenses, estimated fares, initial funds, savings goals, unlock amounts) must be validated as non-negative integer centavos (>= 0), with unlock amounts strictly positive (> 0).
   - Derived intermediate balances (discretionary operating pool, raw net safe-to-spend) can be negative when depleted and must **not** be prematurely clamped inside arithmetic helpers.
   - UI safe-to-spend clamping to ₱0.00 occurs strictly at the designated presentation derivation layer (`deriveSafeToSpend`), accompanied by an explicit positive deficit badge amount.

---

## 5. Domain Contracts (`src/core/domain/types.ts`)

Define all core domain interfaces and types:
- `Centavos`: Alias or type for integer centavos (allowing signed integer values for negative derivations).
- `ISODateString`: String format `YYYY-MM-DD`.
- `TransactionCategory`: `'COMMUTE' | 'NON_COMMUTE'`.
- `Transaction`:
  - `id: string`
  - `date: ISODateString`
  - `amountCentavos: Centavos`
  - `category: TransactionCategory`
  - `description?: string`
- `CampusDayConfig`:
  - `date: ISODateString`
  - `isCampusDay: boolean`
  - `estimatedCommuteCentavos: Centavos`
- `CycleConfig`:
  - `id: string`
  - `startDate: ISODateString`
  - `endDate: ISODateString`
  - `initialOperatingFundsCentavos: Centavos`
  - `originalSavingsTargetCentavos: Centavos`
  - `campusSchedule: Record<ISODateString, CampusDayConfig> | CampusDayConfig[]`
- `CommuteStatus`:
  - `remainingAllowanceCentavos: Centavos`
  - `commuteExcessCentavos: Centavos`
- `SafeToSpendDerivation`:
  - `rawNetCentavos: Centavos`
  - `safeToSpendCentavos: Centavos`
  - `deficitCentavos: Centavos`
  - `isOverBudget: boolean`
- `SavingsUnlockResult`:
  - `newProtectedSavingsCentavos: Centavos`
  - `originalSavingsTargetCentavos: Centavos`
  - `unlockedCentavos: Centavos`
  - `percentPreserved: number | null`
- `CycleStatus`: `'ACTIVE' | 'COMPLETED'`
- `InMemoryRunwayParams`:
  - `cycleConfig: CycleConfig`
  - `currentDate: ISODateString`
  - `transactions: Transaction[]`
- `HistoricalDaySummary`:
  - `date: ISODateString`
  - `isCampusDay: boolean`
  - `commuteAllowanceCentavos: Centavos`
  - `commuteSpentCentavos: Centavos`
  - `nonCommuteSpentCentavos: Centavos`
  - `commuteExcessCentavos: Centavos`
- `InMemoryRunwayProjection`:
  - `currentDate: ISODateString`
  - `remainingDays: number`
  - `cycleStatus: CycleStatus`
  - `totalOperatingSpentCentavos: Centavos`
  - `availableOperatingCentavos: Centavos`
  - `todayCommuteAllowanceCentavos: Centavos`
  - `todayRemainingCommuteAllowanceCentavos: Centavos`
  - `todayCommuteExcessCentavos: Centavos`
  - `futureCommuteReservesCentavos: Centavos`
  - `discretionaryOperatingPoolCentavos: Centavos`
  - `todayBaseTargetCentavos: Centavos`
  - `safeToSpend: SafeToSpendDerivation`
  - `historicalBreakdown: HistoricalDaySummary[]`

---

## 6. Public Boundary Schemas (`src/core/domain/validator.ts`)

Export all Zod schemas and validation helper functions for runtime input validation:
- `isoDateSchema`: Validates `YYYY-MM-DD` regex and verifies calendar existence (rejecting invalid dates like `2026-02-30` or `2026-04-31`).
- `cycleSpanSchema`: Validates that `endDate >= startDate`.
- `centavosSchema`: Validates non-negative integer numbers (`Number.isInteger(n) && n >= 0`).
- `unlockCentavosSchema`: Validates strictly positive integer numbers (`Number.isInteger(n) && n > 0`).
- `remainingDaysSchema`: Validates integer >= 1 for base target calculation.
- `validateSavingsUnlockInputs(params: { originalSavingsTargetCentavos: number, currentProtectedSavingsCentavos: number, unlockAmountCentavos: number })`:
  - Validates non-negative integers.
  - Rejects `unlockAmountCentavos <= 0`.
  - Rejects `unlockAmountCentavos > currentProtectedSavingsCentavos`.
  - Rejects `currentProtectedSavingsCentavos > originalSavingsTargetCentavos`.
- `validatePercentPreservedInputs(originalSavingsTargetCentavos: number, currentProtectedSavingsCentavos: number)`:
  - Validates non-negative integers.
  - Rejects `currentProtectedSavingsCentavos > originalSavingsTargetCentavos`.

---

## 7. Pure Calculation Engine (`src/core/domain/calculator.ts`)

Implement pure calculation functions mapping directly to Decisions 01–08:

### 1. `calculateRemainingDays(cycleEndDate: string, currentDate: string): number` (Decision 01)
- Uses deterministic integer civil-date arithmetic (`toDayOrdinal`): delta = toDayOrdinal(cycleEndDate) - toDayOrdinal(currentDate).
- If delta >= 0, returns delta + 1 (inclusive remaining days).
- If delta < 0, returns 0 (cycle completed).

### 2. `calculateDailyBaseTarget(availableOperatingCentavos: number, remainingDays: number): number` (Decision 05)
- Throws validation error if `remainingDays <= 0`.
- If `availableOperatingCentavos <= 0`, returns `0`.
- Otherwise returns `Math.floor(availableOperatingCentavos / remainingDays)`.

### 3. `calculateCommuteAllowance(isCampusDay: boolean, estimatedCommuteCentavos: number): number` (Decision 02)
- Returns `isCampusDay ? estimatedCommuteCentavos : 0`.

### 4. `calculateCommuteStatus(params: { allowanceCentavos: number, actualCommuteSpentCentavos: number }): CommuteStatus` (Decision 03)
- `remainingAllowanceCentavos = Math.max(0, allowanceCentavos - actualCommuteSpentCentavos)`
- `commuteExcessCentavos = Math.max(0, actualCommuteSpentCentavos - allowanceCentavos)`

### 5. `calculateDiscretionaryOperatingPool(params: { totalActiveOperatingFundsCentavos: number, futureCommuteReservesCentavos: number, todayRemainingCommuteAllowanceCentavos: number }): number` (Decision 02)
- Returns `totalActiveOperatingFundsCentavos - futureCommuteReservesCentavos - todayRemainingCommuteAllowanceCentavos`.
- Signed integer (raw, unclamped).

### 6. `deriveSafeToSpend(params: { todayBaseTargetCentavos: number, todayNonCommuteSpentCentavos: number, todayCommuteExcessCentavos: number }): SafeToSpendDerivation` (Decisions 03 & 04)
- `rawNetCentavos = todayBaseTargetCentavos - todayNonCommuteSpentCentavos - todayCommuteExcessCentavos`
- `safeToSpendCentavos = Math.max(0, rawNetCentavos)`
- `deficitCentavos = Math.max(0, -rawNetCentavos)`
- `isOverBudget = rawNetCentavos < 0`

### 7. `deriveCycleStatus(cycleEndDate: string, localCurrentDate: string): CycleStatus` (Decision 07)
- Returns `localCurrentDate > cycleEndDate ? 'COMPLETED' : 'ACTIVE'`.

### 8. `calculatePercentPreserved(originalSavingsTargetCentavos: number, currentProtectedSavingsCentavos: number): number | null` (Decision 08)
- Validates non-negative integers; throws error if `currentProtectedSavingsCentavos > originalSavingsTargetCentavos`.
- If `originalSavingsTargetCentavos === 0`, returns `null`.
- Returns `Math.round((currentProtectedSavingsCentavos / originalSavingsTargetCentavos) * 100)`.

### 9. `calculateSavingsUnlock(params: { originalSavingsTargetCentavos: number, currentProtectedSavingsCentavos: number, unlockAmountCentavos: number }): SavingsUnlockResult` (Decision 08)
- Validates inputs (rejects <= 0, rejects unlock > protected, rejects protected > target).
- `newProtectedSavingsCentavos = currentProtectedSavingsCentavos - unlockAmountCentavos`
- Preserves `originalSavingsTargetCentavos`.
- `unlockedCentavos = unlockAmountCentavos`.
- `percentPreserved = calculatePercentPreserved(originalSavingsTargetCentavos, newProtectedSavingsCentavos)`.

### 10. `projectInMemoryRunway(params: InMemoryRunwayParams): InMemoryRunwayProjection` (Decision 06)
- Aggregates supplied in-memory transactions and schedule dynamically without database state.
- Dynamic historical commute recalculation: calculates historical campus day commute excess on demand without persisted buckets.
- Re-divides remaining operating capital across `remainingDays`.
- Correctly handles backdated non-commute and commute entries.

---

## 8. Test Suite Requirements

### Boundary Validation Suite (`src/core/domain/validator.test.ts`)
Must implement and verify at least:
- `TEST-VAL-01`: Rejection of non-existent calendar dates (`2026-02-30`).
- `TEST-VAL-02`: Rejection of malformed date strings (`10-05-2026`, `invalid`).
- `TEST-VAL-03`: Rejection of inverted cycle date spans (`endDate < startDate`).
- `TEST-VAL-04`: Rejection of negative user-entry amounts (`-500` centavos).
- `TEST-VAL-05`: Rejection of non-integer monetary amounts (`100.5` centavos).
- `TEST-VAL-06`: Rejection of non-positive remaining days (`remainingDays <= 0`).
- `TEST-VAL-07`: Rejection of unlock amount exceeding current protected balance.
- `TEST-VAL-08`: Rejection of zero or negative unlock amount (`<= 0`).
- `TEST-VAL-09`: Rejection when protected savings exceeds original target (`protected > target`).

### Pure Calculation Suite (`src/core/domain/calculator.test.ts`)
Must implement and verify at least:
- **Decision 01 (Remaining Days):**
  - `TEST-D01-01`: First day of 6-day cycle (`remaining_days = 6`).
  - `TEST-D01-02`: Middle day of cycle (`remaining_days = 3`).
  - `TEST-D01-03`: Final day of cycle (`remaining_days = 1`).
  - `TEST-D01-04`: Completed cycle (`remaining_days = 0`).
  - `TEST-D01-05`: Deterministic civil-date arithmetic across month/leap-year boundaries.
- **Decision 02 (Campus Commute Separation):**
  - `TEST-D02-01`: Campus day isolates today's allowance & future reserves from discretionary pool.
  - `TEST-D02-02`: Home day sets today's commute allowance to ₱0.
  - `TEST-D02-03`: Switching campus to home day releases commute allowance back into discretionary pool.
- **Decision 03 (Commute Expense Spillover):**
  - `TEST-D03-01`: Commute expense under budget (₱90 of ₱120 leaves ₱30 transit; Safe-to-Spend untouched).
  - `TEST-D03-02`: Commute expense exact budget (₱120 of ₱120 leaves ₱0 transit; Safe-to-Spend untouched).
  - `TEST-D03-03`: Commute expense over budget (₱160 of ₱120 creates ₱40 overage deducted from today's Safe-to-Spend).
  - `TEST-D03-04`: Commute expense on Home Day treated entirely as overage against Safe-to-Spend.
- **Decision 04 (Safe-to-Spend Clamping & Deficit):**
  - `TEST-D04-01`: Spending within quota (target ₱150, spent ₱80 -> Safe-to-Spend ₱70, Deficit ₱0, `isOverBudget = false`).
  - `TEST-D04-02`: Spending exceeds quota (target ₱150, spent ₱220 -> Safe-to-Spend ₱0, Deficit ₱70, `rawNet = -7000`, `isOverBudget = true`).
  - `TEST-D04-03`: Depleted total operating capital clamps daily target to ₱0 with explicit deficit.
- **Decision 05 (Floor Division Remainder Absorption):**
  - `TEST-D05-01`: Rejection of `remainingDays <= 0`.
  - `TEST-D05-02`: Integer floor division (10,001 centavos across 3 days yields 3,333 centavos Day 1).
  - `TEST-D05-03`: Remainder absorbed naturally (Day 2 yields 3,334; Day 3 yields 3,334; total spent = 10,001).
  - `TEST-D05-04`: Final day (`remaining_days = 1`) allocates 100% of remaining funds with 0 remainder.
- **Decision 06 (In-Memory Runway Projection):**
  - `TEST-D06-01`: October 5–10 cycle on October 8 (3 days left, ₱600 operating). Adding backdated October 6 expense of ₱90 reduces available capital to ₱510 and October 8 daily target to ₱170/day.
  - `TEST-D06-02`: Dynamic recalculation of historical commute fare without persisted buckets.
  - `TEST-D06-03`: Backdated entry on final active day absorbs full reduction on final day.
- **Decision 07 (Date-Derived Cycle Lifecycle):**
  - `TEST-D07-01`: Active cycle lifecycle (`currentDate <= endDate` yields `'ACTIVE'`).
  - `TEST-D07-02`: Completed cycle lifecycle (`currentDate > endDate` yields `'COMPLETED'`).
  - `TEST-D07-03`: Daemon-independent date comparison upon invocation.
- **Decision 08 (Savings Unlock & Preservation):**
  - `TEST-D08-01`: ₱200 unlocked from ₱500 target: protected balance becomes ₱300, original target remains ₱500, `percentPreserved = 60`.
  - `TEST-D08-02`: Zero original target (`calculatePercentPreserved(0, 0)`) returns `null`.
  - `TEST-D08-03`: Unlock exceeding protected balance throws error.
  - `TEST-D08-04`: Zero or negative unlock throws error.
  - `TEST-D08-05`: Protected exceeding target throws error.

---

## 9. Verification Commands and Completion Criteria

### Verification Commands

All of the following must pass with exit code 0:

```shell
npm test
npm run typecheck
npm run lint
npm run build
```

### Completion Criteria

1. All required validation and calculation tests pass.
2. TypeScript reports zero errors (`tsc --noEmit`).
3. ESLint reports zero errors.
4. The Next.js production build succeeds (`npm run build`).
5. Only the five declared `FINDING (file):` targets are created or modified:
   - `src/core/domain/types.ts`
   - `src/core/domain/validator.ts`
   - `src/core/domain/calculator.ts`
   - `src/core/domain/validator.test.ts`
   - `src/core/domain/calculator.test.ts`
6. `types.ts` and `calculator.ts` contain no prohibited runtime imports.
7. `validator.ts` imports only Zod and local domain types from `./types`, and exports all schemas and validation helpers needed by the tests and calculation boundary.
8. Test files import only Vitest and local modules under `src/core/domain/`.
9. No manifest, lockfile, configuration, application-shell, documentation, or `.lasdk/**` files are modified.
10. No package installation, dependency update, or external network request occurs during implementation.
