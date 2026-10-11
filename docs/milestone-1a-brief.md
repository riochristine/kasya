# Milestone 1A Brief: Project Foundation & Pure Calculation Engine

## 1. Goal and Outcome

* **Goal:** Initialize the Kasya project repository with Next.js App Router, TypeScript, Tailwind CSS, and Vitest, and implement a pure, decoupled TypeScript calculation engine (`src/core/domain/`) that operationalizes all eight approved product decisions.
* **Outcome:** A self-contained, mathematically verified financial engine operating strictly on integer centavos and local calendar dates, accompanied by an automated Vitest test suite executing against in-memory domain structures. The domain module will contain zero imports from React, Next.js, database drivers, or ORMs, establishing the calculation baseline before local persistence (Milestone 1B) or full UI presentation is introduced.

---

## 2. In-Scope Work

1. **Project Foundation & Tooling Setup:**
   * Scaffolding the Next.js App Router project structure with TypeScript.
   * Configuring Tailwind CSS using the supported setup produced by the selected scaffold version.
   * Configuring Vitest for fast, native TypeScript unit testing.
   * Configuring Zod for runtime schema validation on untrusted inputs at the public domain boundary.
2. **Pure Domain Data Contracts (`src/core/domain/types.ts`):**
   * Defining branded or strict integer centavo types.
   * Defining cycle configuration interfaces, calendar day schedule structures, and in-memory transaction models.
   * Defining derived runway state interfaces (safe-to-spend, deficit, commute allowance, cycle status).
   * **Dependency Rule:** Zero imports from React, Next.js, browser globals, database drivers, ORMs, or third-party runtime libraries.
3. **Domain Validation Boundary (`src/core/domain/validator.ts`):**
   * Zod schemas validating public domain inputs: non-negative integer centavos for user entries, strictly positive unlock amounts, calendar date strings (`YYYY-MM-DD`), non-existent calendar date rejection (e.g., `2026-02-30`), and valid cycle date spans (`endDate >= startDate`).
   * Enforcing that `currentProtectedSavingsCentavos` does not exceed `originalSavingsTargetCentavos` unless a future over-saving feature explicitly permits it.
   * **Dependency Rule:** May import Zod.
4. **Pure Calculation & Projection Engine (`src/core/domain/calculator.ts`):**
   * **Decision 01:** Deterministic civil-date remaining-day calculation returning inclusive remaining days when `currentDate <= endDate` and `0` when `currentDate > endDate`. No system clock calls; no millisecond timestamp subtraction.
   * **Decision 02:** Date-derived campus commute reserve separation and discretionary operating pool derivation without premature clamping.
   * **Decision 03:** Commute bucket deduction, remaining transit allowance, and commute overage derivation spilling into today's safe-to-spend.
   * **Decision 04:** Daily safe-to-spend derivation with UI clamping to ₱0.00 and explicit deficit derivation.
   * **Decision 05:** Integer floor division for daily base target; rejects `remainingDays <= 0` (completed cycles receive no daily target).
   * **Decision 06:** Pure in-memory runway projection aggregating supplied in-memory records (October 5–10 cycle with October 8 evaluation and backdated October 6 expense), dynamically recalculating historical campus commute without persisted buckets.
   * **Decision 07:** Date-derived cycle lifecycle status derivation (`ACTIVE` vs. `COMPLETED`) based on local calendar dates without midnight daemons.
   * **Decision 08:** Pure savings unlock and progress calculations: derives `calculatePercentPreserved` (returning `null` when original target is zero) and `calculateSavingsUnlock` reducing current protected savings while preserving original target.
   * **Dependency Rule:** Zero imports from React, Next.js, browser globals, database drivers, ORMs, or third-party runtime libraries.
5. **Automated Domain Test Suites:**
   * `src/core/domain/validator.test.ts`: Verifies runtime boundary schema parsing and rejection of malformed inputs (imports Vitest).
   * `src/core/domain/calculator.test.ts`: Verifies all arithmetic, projection, and edge-case behaviors against Decisions 01–08 using validated inputs (imports Vitest).

---

## 3. Explicit Non-Goals (Out of Scope for Milestone 1A)

* ❌ **No Database or ORM:** No SQLite database file creation, Drizzle ORM configuration, schema generation, or driver selection (deferred to Milestone 1B).
* ❌ **No Finalized Persistence for Savings Unlocks:** No selection of database table structures, balance fields, or audit records for savings unlocks and replenishments (deferred to Milestone 1B).
* ❌ **No Cloud Infrastructure or Hosting:** Zero cloud accounts, Vercel configuration, or Turso/libSQL integration.
* ❌ **No Complete Application UI:** No interactive dashboard cockpit, modals, transaction entry forms, or mobile navigation components.
* ❌ **No User Authentication or Session Management:** No multi-user tenancy, auth providers, or cookies.
* ❌ **No Scheduled Daemons or Cron Tasks:** No midnight background jobs or timer-driven state mutations.
* ❌ **No Arbitrary Code Coverage Percentage Claims:** Verification criterion is that 100% of required domain unit tests pass; no blanket coverage threshold is mandated.

---

## 4. Proposed Files and Directories

```text
kasya/
├── src/
│   ├── app/                                 # Next.js App Router foundation
│   │   ├── layout.tsx                       # Minimal root layout
│   │   ├── page.tsx                         # Placeholder root page (scaffolding only)
│   │   └── globals.css                      # Tailwind base directives
│   └── core/
│       └── domain/                          # PURE DOMAIN MODULE
│           ├── types.ts                     # Types & interfaces (No third-party runtime imports)
│           ├── validator.ts                 # Zod schemas for public boundary validation (Imports Zod)
│           ├── calculator.ts                # Pure math & projection engine (No third-party runtime imports)
│           ├── validator.test.ts            # Public boundary validation test suite (Imports Vitest)
│           └── calculator.test.ts           # Pure calculation unit test suite (Imports Vitest)
├── package.json                             # Dependencies and scripts (test, build, lint)
├── tsconfig.json                            # Strict TypeScript configuration
├── [tailwind configuration]                 # Supported setup produced by selected scaffold version
└── vitest.config.ts                         # Vitest runner configuration
```

---

## 5. Function Contracts & Validation Boundaries

### 5.0 Validation Boundary & Monetary Rules
* **Public Boundary Validation:** Zod schemas in `validator.ts` validate untrusted or unknown inputs (e.g., form inputs, user payloads) before execution.
* **Monetary Validation Rules:**
  * User-entered transaction amounts, commute amounts, savings amounts, allowances, and unlock amounts must be non-negative integer centavos, except that unlock amount must be strictly greater than zero (`> 0`).
  * Derived values such as the raw discretionary operating pool and raw safe-to-spend may be negative when funds are depleted.
  * Derived values must not be prematurely clamped. Clamping occurs only at the UI-facing safe-to-spend presentation layer per Decision 04.
* **Internal Calculation Engine:** Pure arithmetic functions in `calculator.ts` operate strictly on already validated, typed values.
* **Deterministic Civil-Date Arithmetic:** Calendar date arithmetic must not subtract millisecond timestamps or divide by `DAY_MS`. Functions explicitly parse validated `YYYY-MM-DD` components (year, month, day) and calculate stable calendar-day ordinals. Domain functions must not call system clock APIs (`Date.now()`, `new Date()`) internally; the reference date must be passed explicitly as `currentDate`.

---

### 5.1 `calculateRemainingDays(cycleEndDate: string, currentDate: string): number`
* **Decision Ref:** Decision 01 (Inclusive Whole Day).
* **Inputs:**
  * `cycleEndDate`: Validated String (`YYYY-MM-DD`).
  * `currentDate`: Validated String (`YYYY-MM-DD`).
* **Calculation:**
  * Computes stable civil-date ordinal difference: $\Delta_{\text{days}} = \text{toDayOrdinal}(\text{cycleEndDate}) - \text{toDayOrdinal}(\text{currentDate})$.
  * If $\Delta_{\text{days}} \ge 0$: returns $\Delta_{\text{days}} + 1$ (inclusive remaining days).
  * If $\Delta_{\text{days}} < 0$: returns `0` (cycle is completed; never returns a fake 1-day remainder).
* **Output:** Non-negative integer $\ge 0$.
* **Clamping:** Exact integer $\ge 0$.

---

### 5.2 `calculateDailyBaseTarget(availableOperatingCentavos: number, remainingDays: number): number`
* **Decision Ref:** Decision 05 (Integer Floor Division & Remainder Absorption).
* **Inputs:**
  * `availableOperatingCentavos`: Integer centavos.
  * `remainingDays`: Integer.
* **Validation:** Rejects `remainingDays <= 0` (completed cycles receive no daily target).
* **Calculation:** If `availableOperatingCentavos <= 0`, returns `0`. Otherwise `Math.floor(availableOperatingCentavos / remainingDays)`.
* **Output:** Integer centavos $\ge 0$.
* **Clamping:** Returns 0 when available operating balance is negative or zero.

---

### 5.3 `calculateCommuteAllowance(isCampusDay: boolean, estimatedCommuteCentavos: number): number`
* **Decision Ref:** Decision 02 (Campus Commute Separation).
* **Inputs:**
  * `isCampusDay`: Boolean.
  * `estimatedCommuteCentavos`: Integer centavos $\ge 0$.
* **Output:** Integer centavos (`isCampusDay ? estimatedCommuteCentavos : 0`).

---

### 5.4 `calculateCommuteStatus(params: { allowanceCentavos: number, actualCommuteSpentCentavos: number }): CommuteStatus`
* **Decision Ref:** Decision 03 (Direct Bucket Draw + Excess Spillover).
* **Inputs:**
  * `allowanceCentavos`: Integer centavos $\ge 0$.
  * `actualCommuteSpentCentavos`: Integer centavos $\ge 0$.
* **Output Structure:**
  * `remainingAllowanceCentavos`: `Math.max(0, allowanceCentavos - actualCommuteSpentCentavos)`.
  * `commuteExcessCentavos`: `Math.max(0, actualCommuteSpentCentavos - allowanceCentavos)`.
* **Clamping:** Both fields are non-negative integer centavos.

---

### 5.5 `calculateDiscretionaryOperatingPool(params: { totalActiveOperatingFundsCentavos: number, futureCommuteReservesCentavos: number, todayRemainingCommuteAllowanceCentavos: number }): number`
* **Decision Ref:** Decision 02 (Discretionary Pool Isolation).
* **Inputs:**
  * `totalActiveOperatingFundsCentavos`: Integer centavos.
  * `futureCommuteReservesCentavos`: Integer centavos $\ge 0$.
  * `todayRemainingCommuteAllowanceCentavos`: Integer centavos $\ge 0$.
* **Calculation:** `totalActiveOperatingFundsCentavos - futureCommuteReservesCentavos - todayRemainingCommuteAllowanceCentavos`.
* **Output:** Raw integer centavos (may be negative if operating funds are exhausted; not prematurely clamped).

---

### 5.6 `deriveSafeToSpend(params: { todayBaseTargetCentavos: number, todayNonCommuteSpentCentavos: number, todayCommuteExcessCentavos: number }): SafeToSpendDerivation`
* **Decision Ref:** Decision 03 (Spillover Absorption) & Decision 04 (Clamping & Deficit Badge).
* **Inputs:**
  * `todayBaseTargetCentavos`: Integer centavos $\ge 0$.
  * `todayNonCommuteSpentCentavos`: Integer centavos $\ge 0$.
  * `todayCommuteExcessCentavos`: Integer centavos $\ge 0$.
* **Output Structure:**
  * `rawNetCentavos`: `todayBaseTargetCentavos - todayNonCommuteSpentCentavos - todayCommuteExcessCentavos` (raw signed integer, unclamped).
  * `safeToSpendCentavos`: `Math.max(0, rawNetCentavos)` (UI-clamped gauge).
  * `deficitCentavos`: `Math.max(0, -rawNetCentavos)` (UI status badge amount).
  * `isOverBudget`: Boolean (`rawNetCentavos < 0`).

---

### 5.7 `deriveCycleStatus(cycleEndDate: string, localCurrentDate: string): 'ACTIVE' | 'COMPLETED'`
* **Decision Ref:** Decision 07 (Date-Derived Cycle Lifecycle).
* **Inputs:**
  * `cycleEndDate`: Validated String (`YYYY-MM-DD`).
  * `localCurrentDate`: Validated String (`YYYY-MM-DD`).
* **Calculation:** `localCurrentDate > cycleEndDate ? 'COMPLETED' : 'ACTIVE'`.
* **Output:** String literal `'ACTIVE' | 'COMPLETED'`.

---

### 5.8 `calculatePercentPreserved(originalSavingsTargetCentavos: number, currentProtectedSavingsCentavos: number): number | null`
* **Decision Ref:** Decision 08 (Savings Progress Evaluation).
* **Inputs:**
  * `originalSavingsTargetCentavos`: Integer centavos $\ge 0$.
  * `currentProtectedSavingsCentavos`: Integer centavos $\ge 0$.
* **Validation Rules:**
  * Both inputs must be non-negative integer centavos.
  * Rejects if `currentProtectedSavingsCentavos > originalSavingsTargetCentavos` unless a future over-saving feature explicitly permits it.
* **Calculation:**
  * If `originalSavingsTargetCentavos === 0`: returns `null`.
  * Otherwise: returns `Math.round((currentProtectedSavingsCentavos / originalSavingsTargetCentavos) * 100)`.
* **Output:** Integer percentage ($0$ to $100$) or `null`.

---

### 5.9 `calculateSavingsUnlock(params: { originalSavingsTargetCentavos: number, currentProtectedSavingsCentavos: number, unlockAmountCentavos: number }): SavingsUnlockResult`
* **Decision Ref:** Decision 08 (Emergency Buffer Unlock & Target Preservation).
* **Inputs:**
  * `originalSavingsTargetCentavos`: Integer centavos $\ge 0$.
  * `currentProtectedSavingsCentavos`: Integer centavos $\ge 0$.
  * `unlockAmountCentavos`: Integer centavos.
* **Validation Rules:**
  * Rejects `unlockAmountCentavos <= 0` (unlock amount must be strictly greater than zero).
  * Rejects `unlockAmountCentavos > currentProtectedSavingsCentavos` (cannot unlock more than currently protected).
  * Rejects if `currentProtectedSavingsCentavos > originalSavingsTargetCentavos` unless a future over-saving feature explicitly permits it.
* **Calculation:**
  * `newProtectedSavingsCentavos = currentProtectedSavingsCentavos - unlockAmountCentavos`.
  * `originalSavingsTargetCentavos` is preserved unchanged.
  * `unlockedCentavos = unlockAmountCentavos`.
  * `percentPreserved = calculatePercentPreserved(originalSavingsTargetCentavos, newProtectedSavingsCentavos)`.
* **Output Structure:**
  * `newProtectedSavingsCentavos`: Integer centavos $\ge 0$.
  * `originalSavingsTargetCentavos`: Integer centavos $\ge 0$.
  * `unlockedCentavos`: Integer centavos $> 0$.
  * `percentPreserved`: Integer percentage ($0$ to $100$) or `null`.

---

### 5.10 `projectInMemoryRunway(params: InMemoryRunwayParams): InMemoryRunwayProjection`
* **Decision Ref:** Decision 06 (In-Memory Runway Projection & Historical Commute Recalculation).
* **Nature:** Pure in-memory runway projection function aggregating supplied in-memory records. It does not perform or imply database retrieval, persistence, or editing (deferred to Milestone 1B).
* **Timeline Parameters:**
  * Cycle: October 5 through October 10 (`startDate: "2026-10-05"`, `endDate: "2026-10-10"`).
  * Current date: October 8 (`"2026-10-08"`).
  * Remaining days: October 8, 9, and 10 = 3 days.
  * Operating capital before backdated entry: ₱600.00 (60,000 centavos).
  * Backdated entry: October 6 expense of ₱90.00 (9,000 centavos).
* **Calculation Behavior:**
  1. Historical day breakdown reflects the ₱90.00 expense on October 6.
  2. Dynamically recalculates October 6 commute balance using that day's configured estimated commute and actual commute entries, without persisted historical buckets.
  3. Live available operating balance updates to $\text{₱}600.00 - \text{₱}90.00 = \text{₱}510.00$ (51,000 centavos).
  4. October 8 daily base target recalculates to $\lfloor 51,000 / 3 \rfloor = 17,000 \text{ centavos}$ (₱170.00/day).

---

## 6. Required Test Cases Mapped to Decisions 01–08

### Validation Boundary Tests (`validator.test.ts`)
| Test ID | Boundary Check | Input Condition | Expected Result |
| :--- | :--- | :--- | :--- |
| `TEST-VAL-01` | Non-existent calendar date | `"2026-02-30"` | Throws validation error |
| `TEST-VAL-02` | Invalid date format | `"10-05-2026"` or `"invalid"` | Throws validation error |
| `TEST-VAL-03` | Inverted cycle dates | `startDate = "2026-10-10"`, `endDate = "2026-10-05"` | Throws validation error (`endDate >= startDate`) |
| `TEST-VAL-04` | Negative monetary amounts | `-500` centavos for user entries | Throws validation error |
| `TEST-VAL-05` | Non-integer monetary amounts | `100.5` centavos | Throws validation error |
| `TEST-VAL-06` | Zero remaining days divisor | `remainingDays = 0` in base target schema | Throws validation error (`remainingDays >= 1`) |
| `TEST-VAL-07` | Unlock exceeds protected balance | `unlock = ₱300`, `protected = ₱200` | Throws validation error |
| `TEST-VAL-08` | Zero or negative unlock amount | `unlock = ₱0` or `unlock = -₱50` | Throws validation error (`unlockAmount > 0`) |
| `TEST-VAL-09` | Protected savings exceeds target | `protected = ₱600`, `target = ₱500` | Throws validation error (`protected <= target`) |

### Pure Calculation Engine Tests (`calculator.test.ts`)
| Decision | Test Case ID | Test Description | Expected Result |
| :--- | :--- | :--- | :--- |
| **01** | `TEST-D01-01` | First day of 6-day cycle (Oct 5 to Oct 10 on Oct 5) | `remaining_days = 6` |
| **01** | `TEST-D01-02` | Middle day of cycle (Oct 5 to Oct 10 on Oct 8) | `remaining_days = 3` (Oct 8, 9, 10) |
| **01** | `TEST-D01-03` | Final cycle day (`currentDate === cycleEndDate`) | `remaining_days = 1` |
| **01** | `TEST-D01-04` | Completed cycle (`currentDate > cycleEndDate`) | `remaining_days = 0` (never a fake 1-day remainder) |
| **01** | `TEST-D01-05` | Deterministic civil-date arithmetic | Cross-month/leap-year date comparisons produce exact calendar-day differences without clock or timezone offset shift |
| **02** | `TEST-D02-01` | Campus day commute separation | Discretionary pool isolates today's commute allowance & future reserves |
| **02** | `TEST-D02-02` | Home day commute allocation | Today's commute allowance is ₱0; non-reserved funds remain discretionary |
| **02** | `TEST-D02-03` | Campus to Home day toggle | Recalculation returns commute allowance to discretionary pool |
| **03** | `TEST-D03-01` | Commute expense under budget | ₱90 spent of ₱120 allowance leaves ₱30 transit; Safe-to-Spend untouched |
| **03** | `TEST-D03-02` | Commute expense exact budget | ₱120 spent of ₱120 leaves ₱0 transit; Safe-to-Spend untouched |
| **03** | `TEST-D03-03` | Commute expense over budget | ₱160 spent of ₱120 allowance creates ₱40 overage; Safe-to-Spend reduced by ₱40 |
| **03** | `TEST-D03-04` | Commute expense on Home Day | Commute allowance is ₱0; entire expense treated as overage against Safe-to-Spend |
| **04** | `TEST-D04-01` | Spending within daily quota | ₱150 target, ₱80 spent $\rightarrow$ Safe-to-Spend = ₱70, Deficit = ₱0, `isOverBudget = false` |
| **04** | `TEST-D04-02` | Spending exceeds daily quota | ₱150 target, ₱220 spent $\rightarrow$ Safe-to-Spend = ₱0 (clamped), Deficit = ₱70, `rawNet = -7000`, `isOverBudget = true` |
| **04** | `TEST-D04-03` | Overall operating depletion | Depleted total operating capital clamps daily target to ₱0 with explicit deficit; raw pool remains negative |
| **05** | `TEST-D05-01` | Rejection of non-positive remaining days | `calculateDailyBaseTarget` throws when `remainingDays <= 0` |
| **05** | `TEST-D05-02` | Integer centavo floor division | 10,001 centavos across 3 days yields 3,333 centavos on Day 1 |
| **05** | `TEST-D05-03` | Natural remainder absorption | Day 2 yields 3,334 centavos; Day 3 yields 3,334 centavos; total spent = 10,001 |
| **05** | `TEST-D05-04` | Final day complete allocation | On Day 3 (`remaining_days = 1`), 100% of remaining funds allocated; remainder = 0 |
| **06** | `TEST-D06-01` | In-memory runway projection with backdated expense | Oct 5–10 cycle evaluated on Oct 8 (3 days left, ₱600 operating). Adding backdated Oct 6 expense of ₱90 reduces available capital to ₱510 and Oct 8 daily target to ₱170/day |
| **06** | `TEST-D06-02` | Historical commute dynamic recalculation | Backdated commute recalculates historical campus day dynamically using configured fare without persisted buckets |
| **06** | `TEST-D06-03` | Backdated entry on final active day | Adding a past expense when `remaining_days = 1` absorbs the full reduction on the final day |
| **07** | `TEST-D07-01` | Active cycle lifecycle | `currentDate <= endDate` yields `ACTIVE` |
| **07** | `TEST-D07-02` | Completed cycle lifecycle | `currentDate > endDate` yields `COMPLETED` |
| **07** | `TEST-D07-03` | Daemon-independent evaluation | Evaluated purely on date comparison upon invocation |
| **08** | `TEST-D08-01` | Savings unlock calculation | ₱200 unlocked from ₱500 target: protected savings becomes ₱300; original target remains ₱500; 60% preserved via `calculatePercentPreserved` |
| **08** | `TEST-D08-02` | Zero original savings target evaluation | `calculatePercentPreserved(0, 0)` returns `null` directly |
| **08** | `TEST-D08-03` | Reject excess unlock | Requesting unlock exceeding current protected balance throws error |
| **08** | `TEST-D08-04` | Reject zero or negative unlock | Requesting ₱0 or negative unlock throws error |
| **08** | `TEST-D08-05` | Reject protected exceeding target | `calculatePercentPreserved(50000, 60000)` throws error (`protected <= target`) |

---

## 7. Acceptance Criteria (Given-When-Then)

### AC-1: Remaining Days Pacing & Cycle Completion (Decision 01 & 07)
* **Given** a cycle spanning October 5 to October 10 (`endDate = "2026-10-10"`),
* **When** evaluating safe-to-spend on October 5 (`currentDate = "2026-10-05"`),
* **Then** `calculateRemainingDays` returns `6` and `deriveCycleStatus` returns `'ACTIVE'`.
* **When** evaluating on October 8 (`currentDate = "2026-10-08"`),
* **Then** `calculateRemainingDays` returns `3` and `deriveCycleStatus` returns `'ACTIVE'`.
* **When** evaluating on October 10 (`currentDate = "2026-10-10"`),
* **Then** `calculateRemainingDays` returns `1` and `deriveCycleStatus` returns `'ACTIVE'`.
* **When** evaluating on October 11 (`currentDate = "2026-10-11"`),
* **Then** `calculateRemainingDays` returns `0` and `deriveCycleStatus` returns `'COMPLETED'`.

### AC-2: Campus Commute Reserve & Discretionary Pool (Decision 02)
* **Given** a 5-day cycle with 2 remaining campus days having estimated fares of ₱120.00 each,
* **When** evaluating on a campus day with total operating funds of ₱1,000.00,
* **Then** today's commute allowance is ₱120.00 (12,000 centavos), future commute reserves are ₱120.00 (12,000 centavos), and the discretionary pool is ₱760.00 (76,000 centavos).

### AC-3: Commute Expense Spillover (Decision 03)
* **Given** today's commute allowance is ₱120.00 and base Safe-to-Spend is ₱150.00,
* **When** the student logs a ₱160.00 commute expense,
* **Then** remaining commute allowance is ₱0.00, commute excess is ₱40.00, and today's derived Safe-to-Spend is ₱110.00.

### AC-4: Negative Safe-to-Spend Clamping & Raw Net Preservation (Decision 04)
* **Given** today's daily target is ₱150.00 with ₱0 commute excess,
* **When** the student logs a ₱220.00 non-commute expense,
* **Then** `rawNetCentavos` is `-7000`, `safeToSpendCentavos` is clamped to `0`, `deficitCentavos` is `7000`, and `isOverBudget` is `true`.

### AC-5: Centavo Remainder Floor Distribution & Completed Cycle Rejection (Decision 05)
* **Given** an available operating pool of 10,001 centavos across 3 remaining days,
* **When** calculating daily base targets sequentially,
* **Then** Day 1 yields 3,333 centavos, Day 2 yields 3,334 centavos, Day 3 yields 3,334 centavos, leaving exactly 0 centavos remaining.
* **When** calculating daily base targets with `remainingDays <= 0`,
* **Then** `calculateDailyBaseTarget` throws a domain validation error.

### AC-6: Pure In-Memory Runway Projection (Decision 06)
* **Given** an active cycle spanning October 5 to October 10 with ₱600.00 remaining operating capital on October 8 (3 remaining days: Oct 8, 9, 10) giving a ₱200.00/day base,
* **When** an unrecorded ₱90.00 expense from October 6 is projected,
* **Then** the October 6 historical record reflects the ₱90.00 expense, October 8 available operating capital recalculates to ₱510.00, and October 8 daily base target recalculates to ₱170.00/day (₱510 / 3).

### AC-7: Date-Derived Cycle Completion (Decision 07)
* **Given** a cycle with `endDate = "2026-10-15"`,
* **When** the calculation engine evaluates state on local date `"2026-10-16"`,
* **Then** `deriveCycleStatus` returns `'COMPLETED'` and `calculateRemainingDays` returns `0` without background worker execution.

### AC-8: Emergency Savings Unlock & Target Preservation (Decision 08)
* **Given** an original savings target of ₱500.00 and current protected savings of ₱500.00,
* **When** the student executes an emergency unlock of ₱200.00,
* **Then** `newProtectedSavingsCentavos` is 30,000 (₱300.00), `originalSavingsTargetCentavos` remains 50,000 (₱500.00), `unlockedCentavos` is 20,000 (₱200.00), and `percentPreserved` is `60` (computed via `calculatePercentPreserved`).
* **When** evaluating savings progress for a cycle where `originalSavingsTargetCentavos` is `0` via `calculatePercentPreserved(0, 0)`,
* **Then** `calculatePercentPreserved` returns `null`.
* **When** an unlock amount exceeds `currentProtectedSavingsCentavos`,
* **Then** the calculation rejects the operation with a validation error.
* **When** `currentProtectedSavingsCentavos` exceeds `originalSavingsTargetCentavos` (e.g. ₱600 protected vs. ₱500 target),
* **Then** the validation schema and `calculatePercentPreserved` reject the calculation.

---

## 8. Security and Correctness Constraints

1. **Integer Arithmetic Only:** All calculations operate exclusively on integer centavos (`amount * 100`). Fractional centavos floor-divide naturally using `Math.floor`.
2. **Monetary Validation Separation:**
   * User-entered amounts (expenses, commute estimates, savings goals, unlock requests) must be non-negative integer centavos, with unlock amounts strictly positive.
   * Derived metrics (operating pool, raw net safe-to-spend) may be negative and are not prematurely clamped.
   * Clamping is strictly restricted to the UI-facing `safeToSpendCentavos` output per Decision 04.
3. **Deterministic Civil-Date Arithmetic:** Calendar date calculations must explicitly parse validated `YYYY-MM-DD` components (year, month, day) and calculate stable calendar-day ordinals. Date operations must not convert strings using UTC-midnight millisecond subtractions or divide by `DAY_MS`. Domain functions must not call internal system clocks (`Date.now()`, `new Date()`).
4. **Decoupled Domain Layer:**
   * `src/core/domain/types.ts` and `src/core/domain/calculator.ts` must have **zero** imports from React, Next.js, browser globals, database drivers, ORMs, or third-party runtime libraries.
   * `src/core/domain/validator.ts` may import Zod.
   * Test files may import Vitest.
5. **Validation Separation:** Untrusted inputs must pass Zod schema validation at the public domain boundary. Pure arithmetic functions operate on already validated, typed values. Validation tests and calculation tests are distinctly separated.
6. **No Runtime Network Dependencies:** Milestone 1A must not make external network requests, require cloud credentials, transmit telemetry/analytics, or depend on hosted services.

---

## 9. Permitted Dependencies

### Runtime Dependencies
* `next` (Framework foundation)
* `react` & `react-dom` (React core for Next.js App Router)
* `zod` (Runtime schema validation for domain inputs)

### Development Dependencies
* `typescript` (Type checking)
* `vitest` (Fast unit test runner for domain logic)
* Tailwind CSS and any build-time packages required by the supported setup produced by the selected scaffold version.
* `@types/node`, `@types/react`, `@types/react-dom` (Type definitions)

### Explicitly Prohibited in Milestone 1A
* ❌ `drizzle-orm` (Deferred to Milestone 1B)
* ❌ SQLite drivers (`better-sqlite3`, `@libsql/client`, etc. - Deferred to Milestone 1B)
* ❌ Database migration CLI tools (Deferred to Milestone 1B)
* ❌ Component libraries, icon packs, or chart packages
* ❌ Cloud SDKs or deployment adapters

---

## 10. Definition of Done

1. Next.js App Router project initialized with TypeScript, Tailwind CSS, and Vitest configured.
2. `src/core/domain/` created with `types.ts`, `validator.ts`, `calculator.ts`, `validator.test.ts`, and `calculator.test.ts`.
3. Zero imports from React, Next.js, databases, or ORMs in `src/core/domain/types.ts` and `src/core/domain/calculator.ts`.
4. All calculation contracts for Decisions 01–08 (including `calculatePercentPreserved` and `calculateSavingsUnlock`) implemented using integer centavos and date-derived semantics.
5. In-memory runway projection (Decision 06) implemented and verified without database dependencies.
6. Vitest test suite executes cleanly and all required unit tests pass.
7. TypeScript compiler checks pass with zero errors (`tsc --noEmit`).
8. No database files, Drizzle configurations, or cloud settings created.
