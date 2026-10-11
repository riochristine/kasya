# Architecture Proposal: Baon Runway

> **STATUS: PROPOSED (NOT APPROVED)**
> This document outlines candidate architectural foundations, data patterns, and technology tradeoffs for Baon Runway. Final selections remain subject to evaluation during planning and onboarding.

---

## 1. Classification of Architectural Elements

* **[Confirmed product decision]**:
  * Development will execute locally during initial implementation.
  * System will implement a **transaction-based ledger with derived balances** rather than storing mutable balance fields. Balances will be derived dynamically from active transaction records.
  * Because the MVP allows editing and deleting transactions directly, the ledger is **not** strictly immutable. Immutable reversals, append-only logs, and formal audit history may be evaluated for future versions.
  * All financial logic must use **integer-centavo arithmetic** to guarantee calculation accuracy.
  * Core calculation and domain logic must be strictly decoupled from UI rendering to enable automated unit testing.
* **[Individual discovery example]**:
  * Modeling an individual user's monthly cycle and dual-wallet setup (Cash + GCash) will serve as the initial validation scenario for schema design.
* **[Architectural Decision Points Requiring Review]**:
  * **Future Deployment Target:** Deployment to **Vercel** is considered a future candidate, not a confirmed decision. Final deployment targets will be evaluated once the local prototype is validated.
  * **Data Architecture & Privacy:** Local execution during development does not establish a final local-first or zero-telemetry architecture. Production database hosting (e.g., hosted serverless database vs. client storage), offline caching, and data transmission models require explicit architectural approval.
  * Framework selection (Next.js vs. alternative full-stack/SPA architectures).
  * ORM and query layer selection (Prisma vs. Drizzle).
  * Styling approach (Tailwind CSS vs. alternative styling systems).

---

## 2. Technology Candidates & Tradeoff Analysis

### 2.1 Application Framework: Next.js (App Router) [Proposed]
* **Role:** Unified full-stack framework handling React frontend UI and backend Server Actions / API routes.
* **Tradeoffs:**
  * *Advantages:* Direct path to Vercel deployment, cohesive TypeScript typing across client and server, built-in routing and server rendering.
  * *Disadvantages / Risks:* Heavier framework abstraction compared to a lightweight Vite SPA; App Router conventions (caching, server/client boundary rules) introduce cognitive overhead.
* **Alternative:** Vite + React SPA with a lightweight Node/Express or Python backend.

### 2.2 Data Layer & Deployment Candidate Tradeoffs [Unresolved Decision Point]
* **Execution Context:** The current implementation decision is strictly local execution.
* **Future Candidate (Vercel) Tradeoff:** If Vercel is selected for deployment later, standard file-based SQLite (`file:./dev.db`) will not persist across serverless invocations due to ephemeral filesystems. Supporting Vercel would necessitate evaluating serverless database options (e.g., Turso / libSQL, Neon, Supabase) or client-side persistence strategies.
* **ORM Options Under Evaluation:**
  * **Option A: Prisma ORM**
    * *Pros:* Highly readable declarative schema, automatic migration generator, beginner-friendly API.
    * *Cons:* Heavier query engine binary; requires specific adapter configuration on serverless Vercel deployments.
  * **Option B: Drizzle ORM**
    * *Pros:* Lightweight, zero external binaries, SQL-like query builder, seamless compatibility with serverless SQLite drivers (e.g., Turso/libSQL).
    * *Cons:* Requires comfort with SQL expressions and manual migration management.

### 2.3 Styling: Tailwind CSS [Proposed]
* **Role:** Utility-first CSS framework for responsive layout design across mobile and desktop.
* **Tradeoffs:**
  * *Advantages:* Rapid styling iteration, zero runtime CSS overhead, built-in responsive breakpoints for mobile viewport support.
  * *Disadvantages:* Dense HTML class markup; requires familiarity with utility class naming conventions.

### 2.4 Domain Validation: Zod [Proposed]
* **Role:** Schema declaration and runtime validation library.
* **Tradeoffs:**
  * *Advantages:* Guarantees that invalid, negative, or malformed inputs are caught before reaching business logic or database queries; automatically infers TypeScript types.
  * *Disadvantages:* Minimal overhead for schema definitions.

### 2.5 Automated Testing: Vitest [Proposed]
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
Business logic is strictly isolated from React components and database drivers:

```
src/
├── core/runway/
│   ├── types.ts          # Domain entities & interfaces
│   ├── calculator.ts     # Pure math functions (safe-to-spend, burn rate, roll-overs)
│   ├── validator.ts      # Zod validation schemas
│   └── calculator.test.ts # Vitest suite covering edge cases
├── components/           # UI presentation (React)
└── server/               # Database client, queries, and server actions
```

---

## 4. Preliminary Relational Schema (Proposed)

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
To enable robust automated testing:
1. **Unit Tests (Core Math Engine):**
   * Normal pacing calculation across multi-day cycles.
   * Surplus rollover when spending is under budget.
   * Deficit absorption across remaining days when overspending.
   * Internal transfer neutrality (Cash $\leftrightarrow$ E-Wallet).
   * Edge cases: Zero remaining days, zero savings target, single-day cycles, odd-centavo division remainders.
2. **Integration Tests (Data & Actions):**
   * Cycle initialization with day generation.
   * Transaction creation and balance aggregation.
   * Transaction edit and deletion with immediate downstream recalculation.
