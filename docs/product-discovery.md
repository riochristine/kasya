# Product Discovery: Baon Runway

## 1. Executive Summary & Problem Context
* **[Individual discovery example]**: The initial discovery was informed by one PUP student’s experience pacing a monthly allowance across varying campus and home-day schedules. This involved deciding how much could be safely spent on meals and other daily needs while avoiding running short before the next allowance.
* **[Assumption requiring validation]**: Whether the allowance pacing, transit variability, and budgeting challenges experienced by this individual student accurately reflect the broader population of PUP students or Filipino university students requires further empirical validation.
* **[Confirmed product decision]**: The core product concept is **Baon Runway**, a forward-looking, schedule-aware daily spending runway planner designed to protect optional user-defined savings, account for transit expenses, and dynamically compute a daily safe-to-spend limit.

---

## 2. Target Users & Philippine Student Environment
* **[Confirmed product decision]**: The initial target user profile is modeled after Filipino university students and student interns managing allowances across physical cash and digital e-wallets.
* **[Individual discovery example]**: Allowance disbursement schedules vary significantly:
  * The interviewed student receives allowance on a **monthly** cycle.
  * A peer receives allowance on a **daily or per-onsite-class** basis.
* **[Individual discovery example]**: Weekly schedules are hybrid:
  * **Campus Days:** Incur fixed commute costs (jeepney, LRT/MRT, UV Express) and meal expenses.
  * **Home / Online Days:** Incur minimal commute costs with meals primarily eaten at home.
* **[Individual discovery example]**: Funds are split between two primary stores:
  * **Physical Cash:** Essential for public transit and cash-only campus vendors.
  * **E-Wallets (GCash / Maya):** Used for cashless merchants, peer transfers, and online transactions.
* **[Assumption requiring validation]**: The proportion of campus days versus home days across the broader student body is regular enough to make forward-looking commute reservations dependable.
* **[Assumption requiring validation]**: The extent to which broader university students follow similar allowance schedules, cash/e-wallet splits, and campus commuting patterns remains an assumption to be tested.

---

## 3. Savings Habits & The "Pay-Yourself-First" Concept
* **[Individual discovery example]**: The interviewed student personally practices setting aside **at least 40%** of any incoming monthly allowance into savings right away, reserving the remaining 60% for living and school expenses.
* **[Individual discovery example]**: In this student's personal practice, this savings allocation serves multiple concurrent purposes:
  1. An emergency buffer.
  2. Long-term personal savings.
  3. Sinking funds for future planned purchases (e.g., project supplies, personal goals).
* **[Assumption requiring validation]**: Broader student users may not be able or willing to save 40%. Many students may need a lower percentage (e.g., 5%, 10%), a fixed amount (e.g., ₱100/week), or **zero savings allocation** due to tight living margins.
* **[Confirmed product decision]**: "Pay-yourself-first" will be supported as an **optional planning feature**, not an enforced product rule or universal financial recommendation. Users must have full control to set a percentage, a fixed amount, or skip savings entirely.

---

## 4. Current Alternatives & Perceived Gaps
* **[Individual discovery example]**: Currently, students rely on mental accounting, static Google Sheets, or general expense trackers (e.g., Wallet, Money Lover).
* **[Assumption requiring validation]**: Existing budgeting tools fail student users primarily because they are backward-looking (logging past history) rather than forward-looking (calculating daily safe-to-spend based on remaining cycle days and upcoming campus transit costs).

---

## 5. Why a Web Application Is Appropriate
* **[Confirmed product decision]**: A web application allows responsive access on both mobile browsers (for rapid daily logging) and desktop browsers (for cycle planning and reviewing forecasts).
* **[Confirmed product decision]**: Unlike a CLI tool, a web app provides visual clarity for burn rates and runway gauges without requiring terminal setup.

---

## 6. Assumptions Requiring Validation Before Scaling
1. **[Assumption requiring validation]**: Students will consistently log daily transactions if the entry flow takes under 5 seconds.
2. **[Assumption requiring validation]**: Students find a dynamic daily safe-to-spend figure more actionable than traditional category budget limits (e.g., "₱500 for food this week").
3. **[Assumption requiring validation]**: Schedule disruptions (e.g., class suspensions, sudden campus meetings) happen frequently enough to require easy on-the-fly schedule adjustments.
4. **[Assumption requiring validation]**: Broader users will find utility in tracking both Cash and E-wallet balances rather than tracking a single consolidated money pool.
