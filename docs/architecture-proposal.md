# Architecture Proposal: Kasya

> **STATUS: PROVISIONALLY APPROVED**
> Core technology foundations, local persistence direction, and calculation engine boundaries are provisionally approved for local development. Implementation is partitioned into two distinct phases (Milestone 1A: Project Foundation & Pure Calculation Engine; Milestone 1B: Domain Records & Local Persistence). All production hosting, cloud database configurations, and remote deployment targets remain strictly deferred.

---

## 1. Classification of Architectural Elements

* **[Confirmed Product & Architecture Decisions]**:
  * Development will execute locally during initial implementation.
  * System will implement a **transaction-based ledger with derived balances** rather than storing mutable balance fields. Balances will be derived dynamically from active transaction records.
  * All financial logic must use **integer-centavo arithmetic** to guarantee calculation accuracy.
  * Core calculation and domain logic must be strictly decoupled from UI rendering, framework code, and database drivers to enable automated unit testing.
  * **Application Framework:** Next.js (App Router) with TypeScript is provisionally approved for local full-stack development.
  * **Local Persistence:** Local SQLite via Drizzle ORM is provisionally approved for the persistence milestone (Milestone 1B).
  * **Styling System:** Tailwind CSS is selected as a productivity and learning choice for responsive mobile-first UI layout, without implying it is the only viable styling system.
  * **Validation & Testing:** Zod where runtime input validation is needed; Vitest for running automated domain unit tests.
* **[Unresolved Decision Points Deferred to Milestone 1B or Later]**:
  * **Savings Unlock Representation:** The data layer representation of savings unlocks and replenishments (e.g., dedicated transaction type vs. cycle adjustment record vs. balance fields) remains unresolved and will be evaluated during Milestone 1B schema review.
  * **Local SQLite Configuration:** The exact local SQLite database filename, storage location, driver, connection configuration, and Git-ignore treatment will be finalized during Milestone 1B.
  * **Production Deployment & Cloud Hosting:** Hosting targets (e.g., Vercel, Turso/libSQL, or alternative container/serverless providers) are strictly deferred until local prototypes are validated. Zero cloud accounts or configurations will be introduced during initial development.

---

## 2. Technology Candidates & Tradeoff Analysis

### 2.1 Application Framework: Next.js (App Router) [Provisionally Approved]
* **Role:** Unified full-stack framework handling React frontend UI and backend Server Actions / API routes.
* **Tradeoffs:**
  * *Advantages:* Single local process (`npm run dev`) handling frontend and server operations, cohesive TypeScript typing across client and server, built-in routing and server rendering.
  * *Disadvantages / Risks:* Heavier framework abstraction compared to a lightweight Vite SPA; App Router conventions (caching, server/client boundary rules) introduce cognitive overhead.
* **Alternative:** Vite + React SPA with a separate backend service or client-only storage.

### 2.2 Data Layer & Persistence Tradeoffs
* **Execution Context:** Implementation is strictly a local SQLite database file for the initial persistence milestone.
* **ORM Selection:** **Drizzle ORM** (Provisionally Approved for Milestone 1B)
  * *Advantages:* Pure TypeScript schema definition (`schema.ts`), lightweight TypeScript-based query builder, direct mapping for integer centavos (`integer("amount_centavos")`), fast query execution. The exact local SQLite driver will be selected during Milestone 1B based on runtime requirements and ergonomics.
  * *Future Deployment Tradeoff:* Drizzle provides a plausible migration path should a serverless database (e.g., Turso / libSQL) be evaluated later. However, moving from local SQLite to a hosted serverless database would require reviewed changes to the driver, client configuration, credentials, migrations, network failure handling, and user privacy model.
* **Deferred Hosting Candidates:**
  * Vercel, Turso, and all production cloud database options remain deferred. No cloud configuration, credentials, or remote connections will be created in the initial milestones.

### 2.3 Styling: Tailwind CSS [Selected Productivity & Learning Choice]
* **Role:** Utility-first CSS framework for mobile-first responsive layout design across student devices.
* **Selection Context:** Selected as a pragmatic productivity and learning choice for rapid UI iteration, built-in mobile breakpoints, and zero runtime CSS overhead. It is not considered the only styling system capable of implementing Kasya, but provides a cohesive layout workflow.

### 2.4 Domain Validation: Zod [Provisionally Approved]
* **Role:** Schema declaration and runtime validation library.
* **Tradeoffs:**
  * *Advantages:* Guarantees that invalid, negative, or malformed inputs are caught before reaching business logic or database queries; automatically infers TypeScript types.
  * *Disadvantages:* Minimal overhead for schema definitions.

### 2.5 Automated Testing: Vitest [Provisionally Approved]
* **Role:** Unit test runner for pure calculation logic and integration tests.
* **Tradeoffs:**
  * *Advantages:* Fast execution, native TypeScript support, compatible with modern build tooling; enables automated test runners to verify mathematical edge cases without running a browser.

---

## 3. Core Architectural Patterns

### 3.1 Transaction-Based Ledger with Derived Balances
* Rather than mutating stored balance columns (e.g., `UPDATE wallets SET balance = balance - 50`), the application records individual transactions (`INFLOW`, `EXPENSE`, `TRANSFER`).
* Wallet balances and remaining runways are derived aggregates calculated from active records.
* In the MVP, users may edit or delete records to fix errors; the derived balances recompute dynamically. Formal append-only audit histories or compensating reversal transactions are deferred to post-MVP review.
* For `TRANSFER` transactions, any `feeCentavos` is recorded directly on the transfer record and deducted once from the source wallet balance along with the transfer principal.

### 3.2 Integer-Centavo Arithmetic
Standard floating-point numbers in JavaScript (`0.1 + 0.2 === 0.30000000000000004`) lead to accumulated rounding errors.
* **Rule:** All monetary values in the database, API boundaries, and domain logic are represented as integer centavos:
  $$\text{Integer Centavos} = \text{Amount in PHP} \times 100$$
* Decimal formatting (`₱XX.XX`) is strictly a presentation-layer concern handled during UI rendering.

### 3.3 Decoupled Domain Logic (Pure Calculation Engine)
Business logic is strictly isolated into a pure TypeScript module with zero dependencies on React, Next.js, database drivers, or ORM clients:

```text
src/
├── core/domain/                    # PURE DOMAIN MODULE (No React, No Next.js, No DB)
│   ├── types.ts                    # Integer centavo types, domain interfaces
│   ├── calculator.ts               # Pure functions (Decisions 01–08: safe-to-spend, burn rate, remainders)
│   ├── validator.ts                # Zod schemas (runtime input validation)
│   └── calculator.test.ts          # Vitest suite verifying approved calculation rules
├── db/                             # LOCAL DATA LAYER (Deferred to Milestone 1B)
│   ├── schema.ts                   # Drizzle SQLite schema
│   └── client.ts                   # Local SQLite connection
└── app/                            # PRESENTATION LAYER (Deferred past Milestone 1A)
```

#### Core Pure Functions
1. `calculateRemainingDays(cycleEndDate, currentDate)` — Decision 01 (Inclusive whole day).
2. `calculateDiscretionaryOperatingPool(params)` — Decision 02 (Excludes future reserves & today's commute allowance).
3. `deriveDailySafeToSpend(params)` — Decision 03 (Absorbs commute overage; derives remaining safe-to-spend).
4. `clampSafeToSpendWithDeficit(netAmount)` — Decision 04 (Clamps to ₱0.00; derives exact deficit amount).
5. `calculateDailyBaseTarget(availableCentavos, remainingDays)` — Decision 05 (Integer floor division; remainder naturally floats).
6. `calculateBackdatedRecalculation(params)` — Decision 06 (In-memory testing of distributed reduction across remaining days).
7. `deriveCycleStatus(cycleEndDate, localCurrentDate)` — Decision 07 (Date-derived completion state).
8. `calculateSavingsUnlockStatus(originalTarget, currentProtected, unlockAmount)` — Decision 08 (Pure calculation reducing current protected savings while preserving original target for progress reporting; persistence representation deferred).

---

## 4. Preliminary Relational Schema (Subject to Milestone 1B Review)

> **NOTE:** The entity diagram below outlines candidate data structures. The transaction model, wallet definitions, and specific representation of savings unlocks and replenishments will be formally reviewed and finalized in Milestone 1B before any database tables are generated.

```mermaid
erDiagram
    CYCLE ||--o{ CYCLE_DAY : contains
    CYCLE ||--o{ TRANSACTION : tracks

    CYCLE {
        string id PK
        date startDate
        date endDate
        int startingCashCentavos
        int startingEwalletCentavos
        int savingsTargetCentavos "Optional / 0 if none"
        boolean isActive
        datetime createdAt
    }

    CYCLE_DAY {
        string id PK
        string cycleId FK
        date date
        boolean isCampusDay
        int estimatedCommuteCentavos
    }

    TRANSACTION {
        string id PK
        string cycleId FK
        string type "EXPENSE | INFLOW | TRANSFER"
        int amountCentavos
        string sourceWallet "CASH | EWALLET | null"
        string destWallet "CASH | EWALLET | null"
        int feeCentavos
        string category "FOOD | COMMUTE | ACADEMIC | PERSONAL | OTHER"
        string note
        datetime timestamp
    }
```

---

## 5. Testing & Verification Strategy

To guarantee calculation accuracy without premature infrastructure coupling:

1. **Domain Unit Tests (Milestone 1A):**
   * Verifies all applicable approved product decisions (Decisions 01–08) using pure TypeScript functions.
   * Tests the pure recalculation behavior of backdated transactions using in-memory domain inputs (Decision 06).
   * Covers normal pacing, campus commute isolation, commute spillover, centavo division remainders, negative clamping, date-derived cycle completion, and savings unlock calculations.
   * **Verification Criterion:** All required unit tests must pass. (No unapproved blanket code coverage percentage is claimed).
2. **Persistence & Integration Tests (Milestone 1B):**
   * Tests actual persistence, retrieval, editing, deletion, and backdated transaction behavior using SQLite (Decision 06).
   * Transaction creation, editing, and deletion with derived balance aggregation.
   * Local SQLite read/write integrity.

---

## 6. Initial Implementation Milestones

### Milestone 1A: Project Foundation & Pure Calculation Engine
* **Objectives:**
  1. Initialize Next.js project with TypeScript.
  2. Configure Tailwind CSS and Vitest.
  3. Create a pure TypeScript domain module (`src/core/domain/`) with **zero** React, Next.js, database, or ORM imports.
  4. Implement remaining-day calculation (`remaining_days = max(1, (endDate - today) + 1)`).
  5. Implement integer-centavo division (`floor(available / days)`).
  6. Implement discretionary-pool calculation (excluding future commute reserves and today's commute allowance).
  7. Implement commute allowance, remaining allowance, and commute overage derivation.
  8. Implement safe-to-spend and deficit derivation.
  9. Implement date-derived cycle status (`ACTIVE` vs. `COMPLETED`).
  10. Implement pure savings-unlock calculations (reducing current protected savings while preserving original target, without choosing a persistence representation).
  11. Test pure recalculation behavior of backdated transactions using in-memory domain inputs (Decision 06).
  12. Add automated Vitest suite verifying all applicable approved product decisions.
  13. **Boundary:** Do **not** create database tables or build the full UI.

### Milestone 1B: Domain Records & Local Persistence
* **Objectives:**
  1. Review and approve the detailed transaction model.
  2. Decide how savings unlocks and replenishments are recorded in the schema.
  3. Add Drizzle ORM and configure a local SQLite database file (finalizing filename, storage location, driver, connection configuration, and Git-ignore treatment).
  4. Implement data schemas for cycles, cycle days, and transactions.
  5. Test actual persistence, retrieval, editing, deletion, derived wallet balances, and backdated transaction behavior using SQLite (Decision 06).
