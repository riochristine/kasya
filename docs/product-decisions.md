# Product Decision Log: Kasya

This document serves as the single source of truth for resolved product, lifecycle, and calculation specifications in Kasya. Each decision resolves a product, lifecycle, or calculation ambiguity identified during discovery and planning.

---

## Decision 01: Remaining Days Divisor Definition

* **Question Being Resolved:** Does the "remaining days" divisor in the daily safe-to-spend formula include the current day as a whole day, an exclusive day, or a fractional day?
* **Options Considered:**
  1. *Option A (Inclusive Whole Day):* `remaining_days = max(1, (cycle_end_date - current_date) + 1)`. Today counts as 1 full day regardless of time.
  2. *Option B (Exclusive Day with Separate Today Pool):* Today is excluded from future division (`cycle_end_date - current_date`), requiring an isolated "today" allocation.
  3. *Option C (Fractional / Time-Decaying Day):* Divisor shrinks continuously based on elapsed hours in the day.
* **Chosen Behavior:** **Option A (Inclusive Whole Day)**.
* **Reason for Decision:**
  * Avoids moving target syndrome: a student's allowance should not shrink merely because the clock ticked from 1:00 PM to 7:00 PM (many students spend on late dinner or night groceries).
  * Guarantees clean integer arithmetic without division-by-zero errors on the final cycle day (`remaining_days = 1`).
  * Directly matches the student's mental model: *"I have 5 days left to pace my allowance, starting with today."*
* **Concrete Kasya Example:**
  * Cycle: October 1 to October 5 (5 days). Starting operating capital: ₱1,000.00.
  * On October 1 at 8:00 AM, `remaining_days = (5 - 1) + 1 = 5`. Daily target = ₱200.00.
  * If the student opens the app at 8:00 PM on October 1 without having spent anything yet, `remaining_days` is still 5, and their Safe-to-Spend is still ₱200.00.
* **Effect on Calculation Rules:**
  * Formula: `remaining_days = Math.max(1, Math.floor((endDate - today) / DAY_MS) + 1)`.
  * `daily_base_target = Math.floor(available_operating_centavos / remaining_days)`.
  * `safe_to_spend_today = daily_base_target - today_non_commute_expenses`.
* **Effect on User Interface:**
  * The dashboard hero displays: *"₱XX.XX Safe to Spend Today"*.
  * Subtitle displays: *"X days remaining in cycle (including today)"*.
* **Edge Cases / Follow-Up Questions:**
  * Logging into Kasya at 11:55 PM: Today's quota still shows the full daily target for 5 minutes. As soon as the user's local date changes to the next calendar day, recalculation uses the new date, decrementing `remaining_days` by 1, and any unspent funds roll smoothly into the new day's base.
* **Status:** **Approved**

---

## Decision 02: Campus Commute Reserve Allocation

* **Question Being Resolved:** Exactly when and how is a campus day’s reserved commute fare allocated—at the start of the calendar day, dynamically as commute expenses are logged, or at the close of the day?
* **Options Considered:**
  1. *Option A (Date-Derived Day-Start Separation):* When the app evaluates state on a campus day, that day’s estimated fare is treated as today's dedicated commute allowance, separate from future reserves.
  2. *Option B (Dynamic Real-Time Offsetting):* Commute reserve stays locked in an aggregate pool and silently offsets commute expenses.
  3. *Option C (End-of-Day Settlement):* Reserve remains locked until day close, penalizing daily allowance until reconciled.
* **Chosen Behavior:** **Option A (Date-Derived Day-Start Separation)**.
* **Reason for Decision:**
  * Separation of concerns: Transit fare is essential survival money; discretionary allowance covers meals and personal needs. Students should never have to wonder if eating lunch endangers their jeepney ride home.
  * Date-derived without background jobs: Kasya may not be open at midnight. All statuses are evaluated on demand when the app loads or recalculates using the user's local calendar date.
* **Concrete Kasya Example:**
  * Today is a Campus Day with an estimated commute of ₱120.00.
  * When Kasya calculates for today:
    * **Safe-to-Spend Today:** ₱150.00 (Food and daily discretionary needs)
    * **Today's Commute Allowance:** ₱120.00 (Dedicated transit allocation)
* **Effect on Calculation Rules:**
  * **Commute Isolation:** The discretionary pool used to compute daily safe-to-spend strictly excludes both upcoming future commute reserves *and* today's remaining commute allowance:
    $$\text{discretionary\_operating\_pool} = \text{total\_active\_operating\_funds} - \text{future\_commute\_reserves} - \text{today\_remaining\_commute\_allowance}$$
  * This guarantees that reserved commute capital is never counted twice or treated as spendable for food.
  * **On subsequent days:** Any unspent commute from past campus days naturally remains in the net operating ledger without requiring an automated midnight rollover job.
* **Effect on User Interface:**
  * On Campus Days, the dashboard displays:
    * Primary: `₱150.00 Safe to Spend (Food & Daily)`
    * Companion: `₱120.00 Reserved for Transit`
  * On Home / Online Days, the transit companion displays `₱0.00 (Home Day)` or is omitted.
* **Edge Cases / Follow-Up Questions:**
  * If a student stays home unexpectedly, toggling the day to "Home Day" eliminates today's commute allowance and immediately returns the ₱120.00 to the discretionary operating pool upon next recalculation.
* **Status:** **Approved**

---

## Decision 03: Actual Commute Expense Interaction and Spillover

* **Question Being Resolved:** When an actual commute expense is logged on a campus day, how does it interact with the reserved commute pool so the fare is not double-counted, and how are surpluses/deficits handled?
* **Options Considered:**
  1. *Option A (Direct Bucket Draw + Excess Spills to Today's Safe-to-Spend):* Commute logs draw from today's commute allowance first. Excess transit cost immediately reduces today's derived Safe-to-Spend.
  2. *Option B (Direct Bucket Draw + Excess Absorbed Across Remaining Days):* Excess transit cost is spread across all remaining cycle days.
  3. *Option C (Strict Envelope Isolation):* Commute envelope allows negative balances without affecting safe-to-spend.
* **Chosen Behavior:** **Option A (Direct Bucket Draw + Excess Spills to Today's Safe-to-Spend)**.
* **Reason for Decision:**
  * Zero double-counting: Commute expenses draw from today's commute allowance first, leaving the food quota untouched up to the estimated fare.
  * Real-time accountability: If transit exceeds the estimate (e.g., taking an unexpected Grab or tricycle), that cash was spent today. Deriving today's Safe-to-Spend to absorb that excess alerts the student immediately rather than silently deflating future days.
* **Concrete Kasya Example:**
  * Today's Commute Allowance = ₱120.00. Today's Base Target = ₱150.00.
  * **Scenario 1 (Under budget):** Student spends ₱90.00 on jeepneys. Today's remaining commute allowance is ₱30.00. Safe-to-Spend remains ₱150.00. On tomorrow's date, the unspent ₱30.00 is naturally part of the general operating ledger.
  * **Scenario 2 (Over budget):** Student spends ₱160.00 on Grab. Commute allowance covers ₱120.00. Commute excess is ₱40.00. Today's Safe-to-Spend derives to $\text{₱}150.00 - \text{₱}40.00 = \text{₱}110.00$.
* **Effect on Calculation Rules:**
  * All values are strictly derived on demand without state mutations:
    $$\text{today\_commute\_spent} = \sum \text{amountCentavos of today's COMMUTE transactions}$$
    $$\text{today\_commute\_allowance} = \text{isCampusDay} \ ? \ \text{estimatedCommuteCentavos} : 0$$
    $$\text{today\_remaining\_commute\_allowance} = \max(0, \text{today\_commute\_allowance} - \text{today\_commute\_spent})$$
    $$\text{today\_commute\_excess} = \max(0, \text{today\_commute\_spent} - \text{today\_commute\_allowance})$$
    $$\text{today\_non\_commute\_spent} = \sum \text{amountCentavos of today's non-commute transactions}$$
    $$\text{safe\_to\_spend\_today} = \text{today\_base\_target} - \text{today\_non\_commute\_spent} - \text{today\_commute\_excess}$$
    *(clamped to ₱0.00 in the UI per Decision 04)*
* **Effect on User Interface:**
  * Today's transit companion card dynamically reflects remaining transit allowance.
  * If transit exceeds allowance, a badge indicates: *"₱40.00 transit overage deducted from today's safe-to-spend"*.
* **Edge Cases / Follow-Up Questions:**
  * Commute expense logged on a designated Home Day: Because estimated commute is ₱0.00, `today_commute_excess` equals the full expense amount, deriving directly against today's Safe-to-Spend.
* **Status:** **Approved**

---

## Decision 04: Negative Safe-to-Spend Representation and Clamping

* **Question Being Resolved:** If cumulative overspending exceeds available operating capital (or today's spending exceeds today's quota), how should negative values be represented in the UI?
* **Options Considered:**
  1. *Option A (Clamped to ₱0.00 with Deficit Warning Badge):* Primary hero gauge clamps to ₱0.00; explicit status badge displays the exact overage amount.
  2. *Option B (Raw Signed Negative Number):* Primary gauge displays `-₱150.00` in red text.
  3. *Option C (Hybrid):* Signed negative for today, clamped to ₱0.00 for future projections.
* **Chosen Behavior:** **Option A (Clamped to ₱0.00 with Deficit Warning Badge)**.
* **Reason for Decision:**
  * "Safe-to-Spend: -₱150" is an oxymoron and physically impossible in practice. A student has ₱0.00 safe to spend when over budget.
  * Reduces defeatism while preserving complete mathematical transparency through an accompanying deficit badge.
* **Concrete Kasya Example:**
  * Today's daily target was ₱150.00. Student logs a ₱220.00 textbook expense.
  * Primary Gauge: **₱0.00 Safe to Spend**
  * Status Badge: **Over budget by ₱70.00 today** (warning amber/red).
  * If overall operating funds are completely exhausted, future days show **₱0.00/day** with a banner: *"Operating balance depleted by ₱120.00"*.
* **Effect on Calculation Rules:**
  * Raw calculation: $\text{net\_today} = \text{today\_target} - \text{today\_expenses}$.
  * UI Display Safe-to-Spend: $\max(0, \text{net\_today})$.
  * UI Deficit Amount: $\max(0, -\text{net\_today})$.
* **Effect on User Interface:**
  * Hero gauge changes styling to an alert color scheme when clamped to ₱0.00.
  * Deficit badge shows exact overage and suggests pacing advice (e.g., *"Spend ₱0 today to help restore runway"*).
* **Edge Cases / Follow-Up Questions:**
  * Deleting an erroneous transaction immediately restores the clamped ₱0.00 gauge back to its positive safe-to-spend value.
* **Status:** **Approved**

---

## Decision 05: Fractional Centavo Remainder Distribution

* **Question Being Resolved:** When dividing integer centavos across remaining days yields a fractional remainder (e.g., 10,001 centavos across 3 days leaves 2 centavos), how is the remainder allocated?
* **Options Considered:**
  1. *Option A (Natural Dynamic Absorption / Floor):* `daily_target = floor(available_centavos / remaining_days)`. Remainder stays in the pool and absorbs naturally as days advance.
  2. *Option B (Front-Load to Today):* Add remainder centavos directly into today's quota.
  3. *Option C (Back-Load to Final Day):* Hold remainder centavos in reserve until the final calendar day.
* **Chosen Behavior:** **Option A (Natural Dynamic Absorption / Floor)**.
* **Reason for Decision:**
  * Zero artificial logic or special-case state needed.
  * Perfect mathematical conservation: because balances are derived dynamically from active records, on the final day (`remaining_days = 1`), `available_centavos / 1` allocates 100% of all remaining centavos with exactly zero remainder.
* **Concrete Kasya Example:**
  * 10,001 centavos (₱100.01) across 3 days:
    * **Day 1 (3 days left):** $\lfloor 10,001 / 3 \rfloor = 3,333$ centavos (₱33.33). Student spends ₱33.33. Remaining = 6,668 centavos.
    * **Day 2 (2 days left):** $\lfloor 6,668 / 2 \rfloor = 3,334$ centavos (₱33.34). One remainder centavo is absorbed naturally.
    * **Day 3 (1 day left):** $\lfloor 3,334 / 1 \rfloor = 3,334$ centavos (₱33.34). Remaining centavos are fully absorbed. Total spent = $33.33 + 33.34 + 33.34 = 100.01$.
* **Effect on Calculation Rules:**
  * Pure integer floor division: `daily_centavos = Math.floor(available_operating_centavos / remaining_days)`.
* **Effect on User Interface:**
  * All currency formatting uses standard two-decimal centavos (`₱XX.XX`).
  * No floating-point rounding oddities (`0.30000000000000004`) can ever appear.
* **Edge Cases / Follow-Up Questions:**
  * Division when `remaining_days` is 1 always returns the exact centavo balance.
* **Status:** **Approved**

---

## Decision 06: Backdated Transaction Handling and Dynamic Recalculation

* **Question Being Resolved:** How do backdated expenses (e.g., logging a Tuesday lunch expense on Thursday) affect historical records versus the current day's active daily runway?
* **Options Considered:**
  1. *Option A (Historical Integrity + Distributed Live Runway Absorption):* Transaction is stored on Tuesday in history; the reduction in operating capital is distributed across today and all remaining days.
  2. *Option B (Deduct Entire Expense from Today):* Charged 100% to today's daily quota.
  3. *Option C (Freeze Past Days):* Disallow backdated entries.
* **Chosen Behavior:** **Option A (Historical Integrity + Distributed Live Runway Absorption)**.
* **Reason for Decision:**
  * Preserves historical audit truth: Tuesday's history shows what was actually spent on Tuesday.
  * Fair distribution: Backdated spending reduces overall operating capital, which Kasya re-divides across today and all remaining days (`available_operating_capital / remaining_days`). It does not penalize today with 100% of the past cost.
  * No persisted bucket assumptions: Past campus days are recalculated dynamically using that date's configured estimated commute allowance and all actual commute transactions recorded for that date.
* **Concrete Kasya Example:**
  * On Thursday morning, remaining operating capital is ₱600.00 across 3 remaining days (Thursday, Friday, Saturday) = ₱200.00/day base.
  * Student logs an unrecorded ₱90.00 Tuesday expense.
  * Tuesday's historical day log now reflects the ₱90.00.
  * Available operating capital becomes $\text{₱}600.00 - \text{₱}90.00 = \text{₱}510.00$.
  * Thursday's recalculated base quota is $\lfloor \text{₱}510.00 / 3 \rfloor = \text{₱}170.00/\text{day}$. The ₱90.00 expense reduced today's quota by ₱30.00, distributing the remaining ₱60.00 across Friday and Saturday.
* **Effect on Calculation Rules:**
  * Ledger queries derive balances from all active transaction records up to the current calculation moment.
  * **Backdated Commute Recalculation:** If a backdated transaction is marked `COMMUTE` on a historical campus day, Kasya dynamically recalculates that historical date using its recorded `estimatedCommuteCentavos` and all commute transactions on that date. Any historical commute excess is absorbed into historical ledger aggregates; no historical bucket entities are created or mutated.
* **Effect on User Interface:**
  * Past calendar day views update their expense totals.
  * Dashboard instantly updates today's derived quota.
* **Edge Cases / Follow-Up Questions:**
  * If a past expense is entered while the current date is the final active cycle day, remaining_days is 1, so the full reduction affects the final day’s available runway.
* **Status:** **Approved**

---

## Decision 07: Cycle End-Date Lifecycle

* **Question Being Resolved:** What happens when the current date passes the cycle's end date?
* **Options Considered:**
  1. *Option A (Date-Derived Freeze + Review Summary & Setup Prompt):* When next opened past the end date, Kasya presents the completed cycle summary and prompts the user to start a new cycle.
  2. *Option B (Automatic Rolling Transition):* Background job auto-generates a new cycle.
  3. *Option C (Indefinite Extension):* Keeps cycle active past end date.
* **Chosen Behavior:** **Option A (Date-Derived Freeze + Review Summary & Setup Prompt)**.
* **Reason for Decision:**
  * Date-derived without background daemons: Kasya relies on the user's local calendar date upon loading. If `local_current_date > cycle.endDate`, Kasya dynamically presents the completed state.
  * Real-world disbursement variability: University allowances arrive on irregular dates with varying amounts; auto-creating a cycle risks invalid financial assumptions.
  * Milestone reflection: Celebrates savings achieved and gives the student intentional control over starting their next cycle.
* **Concrete Kasya Example:**
  * Cycle ends October 15. Student does not open the app on October 16.
  * When the student next opens Kasya on October 17, Kasya compares local date (Oct 17) against `endDate` (Oct 15) and immediately displays the Cycle Summary view:
    * *"Cycle Complete! You protected ₱500.00 in savings (100% of goal)."*
    * Ending Balances: Cash: ₱120.00 | GCash: ₱250.00.
    * Primary Action: **"Start Next Cycle"** (pre-filling cash and GCash rollover balances).
* **Effect on Calculation Rules:**
  * Cycle state is derived on load:
    $$\text{cycle\_status} = (\text{local\_current\_date} > \text{cycle.endDate}) \ ? \ \text{COMPLETED} : \text{ACTIVE}$$
  * A completed cycle permits no further daily safe-to-spend derivation; its ending ledger totals are frozen for summary review.
* **Effect on User Interface:**
  * Replaces the daily cockpit with the Cycle Summary Card and "Start Next Cycle" CTA.
* **Edge Cases / Follow-Up Questions:**
  * Early closure: If a new allowance arrives 2 days early, the user can explicitly trigger "Close Cycle Early" to transition into the summary and setup flow.
* **Status:** **Approved**

---

## Decision 08: Buffer Breach Policy (Savings Target vs. Operating Depletion)

* **Question Being Resolved:** If operating funds are exhausted, does the application allow an explicit action to draw from the savings reserve, or are operating funds strictly locked?
* **Options Considered:**
  1. *Option A (Explicit Emergency Unlock with Intentional Friction):* Savings is protected by default. If operating funds deplete, an explicit confirmation action unlocks funds from protected savings into operating capital, updating current savings while preserving the original target.
  2. *Option B (Strict Lockout):* Savings is completely sealed; operating balance runs negative indefinitely.
  3. *Option C (Automatic Silent Bleed):* Expenses draw from savings without user awareness.
* **Chosen Behavior:** **Option A (Explicit Emergency Unlock with Intentional Friction)**.
* **Reason for Decision:**
  * Reflects student reality: Emergency buffers exist specifically to prevent catastrophic debt or starvation during crises (illness, urgent academic supplies).
  * Separation of Original Target vs. Current Protected Savings: Unlocking savings reduces the *current protected savings balance*, but preserves the *original savings target*. The student can still see their progress and shortfall against what they originally planned to save.
  * Intentional friction: A confirmation step ensures the student makes a mindful choice rather than casually dipping into savings.
* **Concrete Kasya Example:**
  * Original Savings Target: ₱500.00. Current Protected Savings: ₱500.00. Operating Capital: ₱0.00.
  * Student faces an emergency ₱200.00 medical prescription.
  * They choose **"Emergency Unlock from Savings"**, specify ₱200.00, and confirm.
  * **Current Protected Savings** decreases to ₱300.00.
  * **Original Savings Target** remains ₱500.00.
  * **Operating Capital** increases by ₱200.00.
  * Dashboard displays: *"Protected Savings: ₱300.00 / ₱500.00 target (60% preserved)"*.
* **Effect on Calculation Rules:**
  * Kasya tracks two distinct concepts:
    1. $\text{original\_savings\_target}$: Fixed planning baseline established at cycle start.
    2. $\text{current\_protected\_savings}$: Live protected balance ($\text{original\_savings\_target} - \text{unlocked\_centavos}$).
  * $\text{discretionary\_operating\_pool}$ recalculates immediately with the newly released funds.
  * **Architecture Boundary Notice:** The underlying data layer representation of savings unlocks and replenishments (e.g., dedicated transaction types, balance adjustments, or wallet structures) is strictly an architectural decision to be finalized during schema design. This product decision defines only the domain behavior: intentional friction, reduction of current protected savings, preservation of original target for progress reporting, and immediate availability of unlocked funds in operating runway.
* **Effect on User Interface:**
  * Emergency button appears when operating capital reaches ₱0.00: *"Unlock Emergency Funds from Savings"*.
  * Confirmation modal explains: *"This will draw ₱200.00 from your emergency buffer. Your protected savings will decrease from ₱500.00 to ₱300.00 against your original ₱500.00 target. Confirm unlock?"*
* **Edge Cases / Follow-Up Questions:**
  * Replenishing savings: If unexpected funds arrive later, the student can allocate funds back to protected savings, restoring progress toward the original target.
* **Status:** **Approved**
