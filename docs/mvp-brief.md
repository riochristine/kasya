# MVP Brief: Kasya

## 1. Product Goal
Enable college students to pace their allowance across custom time cycles, optionally ring-fence savings, account for transit expenses on campus days, and maintain a dynamic, daily "safe-to-spend" runway that prevents mid-cycle financial depletion.

---

## 2. Intended Users
* **[Confirmed product decision]**: Filipino university students (initially PUP Iskolars and student interns) managing allowance cycles across cash and e-wallets.

---

## 3. Confirmed MVP Features
1. **Cycle Configuration ("Flight Plan"):**
   * Configurable start date and end date (supports monthly cycles, weekly cycles, or custom date ranges).
   * Starting balance capture for Cash and E-Wallet (GCash/Maya).
2. **User-Configurable Savings Allocation (Optional):**
   * User chooses whether to allocate savings as a percentage, a fixed amount, or zero.
   * Any allocated savings are ring-fenced from the daily operating spending capital.
3. **Schedule-Aware Commute Reservation:**
   * Day-by-day toggle between **Campus Day** and **Home Day**.
   * Estimated roundtrip commute fare is reserved for each scheduled campus day.
4. **Multi-Wallet Tracking & Internal Transfers:**
   * Independent balance tracking for Cash and E-Wallet.
   * Internal transfer logging (e.g., GCash to Cash cash-out) with optional transaction fee tracking.
5. **Daily Runway Dashboard ("The Cockpit"):**
   * Prominent display of **Today's Safe-to-Spend (₱)**.
   * Visual indicator of runway health (On Track, Tightening, Warning).
6. **Quick-Log Expense Entry:**
   * Streamlined entry form: Amount, Category (Food, Commute, Academic, Personal, Other), Wallet (Cash vs. E-Wallet), optional Note.
7. **Dynamic Daily Re-balancing Engine:**
   * Unspent daily allowance rolls forward evenly across remaining cycle days.
   * Daily overspending is dynamically absorbed across remaining cycle days to protect savings and commute reserves.
8. **Transaction History & Ledger:**
   * Chronological transaction feed with edit and delete/undo capabilities.

---

## 4. Explicit Non-Goals (Out of Scope for MVP)
* ❌ Automated bank or e-wallet integrations (no GCash/Maya scraping or APIs).
* ❌ Receipt scanning or SMS parsing.
* ❌ Multi-user shared budgets, social feeds, or peer splitting.
* ❌ Multi-currency or investment portfolio tracking.
* ❌ Conversational AI chatbots or prompt wrappers.

---

## 5. Main User Journeys
* **Journey 1: Cycle Setup (Start of Cycle):**
  User inputs cycle start and end dates, enters starting cash and e-wallet amounts, optionally configures a savings target (or leaves it at 0), and toggles campus vs. home days. The app computes total operating capital and sets the initial daily safe-to-spend allowance.
* **Journey 2: Quick Daily Expense Logging:**
  User purchases a meal on campus. Opens the app, inputs the amount, selects wallet and category, and submits. Today's safe-to-spend allowance updates immediately.
* **Journey 3: Wallet Rebalancing (Cashing out):**
  The user withdraws cash from an e-wallet at a store that charges a fee. The user logs a single `TRANSFER` transaction: Source (`E-WALLET`), Destination (`CASH`), Amount (e.g., ₱500), and Fee (e.g., ₱10). The `E-WALLET` balance decreases by ₱510, the `CASH` balance increases by ₱500, and the ₱10 fee is absorbed once as part of the transfer without creating a separate redundant expense record.
* **Journey 4: Correcting an Error:**
  User notices an incorrect expense entry. Deletes or edits the record in the ledger; the daily allowance and remaining runway recalculate instantly.

---

## 6. Functional Requirements
* **FR-01:** System must allow creating an active cycle with start date, end date, starting Cash, and starting E-Wallet amounts.
* **FR-02:** System must support an optional user-configured savings target (percentage, fixed amount, or zero) that is excluded from the operating spending pool.
* **FR-03:** System must allow tagging each cycle day as Campus Day or Home Day, reserving the specified commute fare for Campus Days.
* **FR-04:** System must record expenses tagged with amount, date, wallet, category, and optional note.
* **FR-05:** System must record internal transfers between Cash and E-Wallet with an integrated `feeCentavos` attribute, deducting the fee exactly once from the source wallet without creating a separate expense transaction or altering net operating capital beyond the fee itself.
* **FR-06:** System must compute and display a daily safe-to-spend allowance based on remaining operating funds and remaining cycle days.
* **FR-07:** System must allow editing and deleting existing transactions with immediate recalculation of all downstream metrics.
* **FR-08:** System must display visual warnings when daily spending threatens the remaining operating runway or compromises reserved commute funds. *(Note: Ordinary spending does not warn about threatening savings because savings are ring-fenced from operating capital; a savings warning would apply only if an explicit savings-withdrawal feature is introduced).*

---

## 7. Financial Calculation Requirements
* **Integer Arithmetic:** All currency values must be stored and calculated as integer centavos (₱1.00 = 100 centavos) to prevent floating-point drift.
* **Operating Capital:**
  $$\text{Operating Capital} = (\text{Total Starting Funds}) - (\text{Configured Savings Target})$$
  *(Where Configured Savings Target defaults to 0 if not set).*
* **Reserved Commute:**
  $$\text{Reserved Commute} = \sum_{\text{Remaining Campus Days}} (\text{Daily Commute Fare})$$
* **Dynamic Daily Safe-to-Spend:**
  $$\text{Today's Safe-to-Spend} = \frac{\text{Current Operating Balance} - \text{Remaining Reserved Commute}}{\text{Remaining Days in Cycle}}$$
* **Surplus/Deficit Distribution:** Any unspent or overspent amount relative to a day's target is redistributed across the remaining cycle days.
* **Transfer Balance Impact:** For a transfer with amount $A$ and fee $F$ from Source to Destination:
  $$\Delta \text{Source Wallet} = -(A + F)$$
  $$\Delta \text{Destination Wallet} = +A$$
  $$\Delta \text{Total Operating Capital} = -F$$
* **Mid-Cycle Inflow Allocation:** Additional funds received mid-cycle must be allocated according to explicit user selection (e.g., added to operating capital, added to savings, or custom split).

---

## 8. Security, Privacy, Accessibility, and Usability
* **Hosting & Privacy Status [Architectural Decision Requiring Review]:** Development will execute locally for the initial version. Local execution during development does not imply that the eventual production deployment will be local-first, nor does it guarantee that no data leaves the client device in future iterations. Future hosting, persistent storage, offline synchronization, and privacy boundaries remain open architectural decisions subject to explicit review.
* **Validation:** Strict runtime validation on all numerical inputs to reject negative amounts, non-numeric values, or malformed payloads.
* **Speed:** Core logging interactions must be operable within 5 seconds on mobile viewport widths.
* **Accessibility:** Currency values must be clearly formatted with standard currency markers (₱) and accessible contrast ratios.

---

## 9. Acceptance Criteria
1. User can create a cycle of any length (e.g., 5 days or 30 days) with starting cash and e-wallet balances.
2. If a user sets a savings target (e.g., ₱500 or a specific percentage), that amount is strictly excluded from the operating balance. If skipped, savings target is ₱0.
3. In a calculation test scenario with an example 40% savings target, the calculation engine correctly reserves 40% of starting funds as savings and treats the remaining 60% as operating capital.
4. Marking campus days with an estimated fare reserves the exact total commute cost from operating capital.
5. Transferring funds between Cash and E-Wallet adjusts individual wallet balances without changing the total operating balance (apart from any logged fee).
6. Spending less than the safe-to-spend limit increases the daily allowance for future days; spending more reduces it.
7. Deleting or editing a past transaction immediately restores balances and updates the runway calculation.

---

## 10. Resolved Calculation Specifications

The following calculation and lifecycle specifications have been formally resolved and approved. Complete decision rationale, calculation formulas, and UI behaviors are documented in [`docs/product-decisions.md`](./product-decisions.md).

1. **Remaining Days Definition:** **Inclusive Whole Day (`(endDate - today) + 1`)**. Today always counts as 1 full day; on the final day, the divisor is `1`. Daily safe-to-spend tracks: `Today's Base Quota - Today's Logged Non-Commute Spending`.
2. **Commute Reserve Release Timing:** **Day-Start Separation**. When evaluated on a campus day according to the user's local date, that day’s estimated transit cost is allocated to a dedicated **"Today's Commute Allowance"**, displaying separately from discretionary food allowance.
3. **Commute Expense Interaction & Spillover:** **Direct Bucket Draw + Excess Spillover**. Commute expenses deduct strictly from today's commute allowance first (preventing double-counting against food). Unspent transit funds remain in the general operating ledger on subsequent days. Any transit overspend immediately reduces today's derived Safe-to-Spend limit.
4. **Negative Safe-to-Spend Representation:** **Clamped to ₱0.00 with Deficit Warning Badge**. When today's quota or total operating capital is exceeded, the hero gauge clamps to **₱0.00**, accompanied by an alert badge showing the exact deficit (e.g., `Over budget by ₱70.00`). Depleted future days clamp to `₱0.00/day`.
5. **Centavo Remainder Distribution:** **Natural Dynamic Absorption (Floor)**. `daily_target = floor(available_centavos / remaining_days)`. Remainder centavos stay in the active balance and absorb naturally day-by-day. On the final day (`remaining_days = 1`), 100% of remaining funds are allocated with zero remainder.
6. **Backdated Transactions:** **Historical Audit Integrity + Live Runway Absorption**. Backdated expenses are timestamped under their actual calendar date in history. Remaining operating capital updates immediately, distributing the reduction across today and remaining cycle days. Historical campus days recalculate dynamically without assuming persisted buckets.
7. **Cycle End-Date Lifecycle:** **Date-Derived Freeze + Review Summary & Setup Prompt**. When the user's local calendar date is past `endDate`, the cycle presents a completed summary screen displaying savings achieved and spending breakdown, prompting the user to start a new cycle with pre-filled rollover balances.
8. **Buffer Breach Policy:** **Explicit Emergency Unlock with Intentional Friction**. Savings is strictly locked against routine expenses. In an emergency, the student can execute a deliberate, confirmed action to unlock funds from current protected savings to operating capital while preserving the original savings target for progress reporting.
