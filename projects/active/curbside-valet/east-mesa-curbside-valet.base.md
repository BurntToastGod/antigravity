# East Mesa Curbside Valet — Base Business File (Source of Truth)

Last updated: 2026-04-25 (America/Phoenix)

## Companion files (this pack)

- Ops + SOP: `east-mesa-curbside-valet.ops-sop.md`
- Customer agreement (plain language): `east-mesa-curbside-valet.customer-agreement.md`
- Canva copy (2 versions, 2-sided): `east-mesa-curbside-valet.canva-copy.md`
- Signup + tracking templates: `east-mesa-curbside-valet.signup-tracking.md`

## How to use this file (for other models)

- Treat this document as the single source of truth for the business.
- If you see missing variables (placeholders) or contradictions, ask concise clarifying questions before generating final copy.
- Keep outputs practical, short, and ready-to-use (flyers, posts, scripts, agreements, checklists).
- Do not invent legal claims (insurance, licensing, guarantees) unless explicitly provided here.

---

## 1) Quick Summary

**Business concept:** Recurring convenience service in East Mesa, AZ: handle **trash + recycle bins (out + back in every pickup)** plus **biweekly dog poop cleanup**.  
**Goal:** Simple subscription that customers can set and forget; route-style work; easy referrals.

---

## 2) Variables / Placeholders (fill these in)

- `BUSINESS_NAME`: East Mesa Curbside Valet (or custom)
- `OWNER_NAME`:
- `PHONE_NUMBER`:
- `SERVICE_AREA`: East Mesa (add zip codes if desired)
- `NEIGHBORHOOD_ONLY`: yes (market only in one neighborhood; no travel pricing)
- `TRASH_PICKUP_DAY`:
- `RECYCLE_PICKUP_DAY`:
- `BIN_OUT_RULE`: choose one (same rule for trash + recycle)
  - Option A: Morning-of (bins out by `7:00 AM` on pickup day)
  - Option B: Night-before (bins out by `9:00 PM` the night before pickup)
- `BIN_RETURN_BY`: `7:00 PM` (same-day return window)
- `POOP_CLEAN_DAY`: (e.g., Saturday)
- `MIN_TERM_WEEKS`: 8
- `CANCEL_NOTICE_DAYS`: 7
- `PAYMENT_METHOD`: (Stripe link / Venmo / Cash App / Zelle)
- `PAYMENT_DAY_RULE`: (recommended: bill on the 1st; prorate first month if desired)

---

## 3) Offers (what we sell)

### Core: Full Curbside Valet (Weekly)

We move **trash + recycle** bins:

- **Out** according to `BIN_OUT_RULE`
- **In** after city pickup, returned by `BIN_RETURN_BY`

Important: In this neighborhood, **trash and recycle are on different days**, so valet is sold as either:

- Trash-only valet, recycle-only valet, or a discounted bundle covering both pickup days.

### Add-on: Poop Cleanup (Biweekly)

Every other week on `POOP_CLEAN_DAY`:

- Scoop accessible yard areas
- Bag waste and place in customer trash bin (default)

### Included “Freshen” (differentiator; low effort)

After bin return, we do a quick **deodorizer spray** inside each bin (takes seconds).  
This is not a wash and does not remove caked-on grime.

### Optional Upsell: Bin Wash (monthly or quarterly)

Scheduled rinse/scrub/deodorize (details in Section 5). Sell as an add-on, not the main offer.

---

## 4) Pricing (default)

All plans are **monthly autopay**.

### Plan A — Trash Valet (weekly, out + in)

- **$49/mo**

### Plan B — Recycle Valet (weekly, out + in)

- **$49/mo**

### Plan C — Full Valet Bundle (trash + recycle, both pickup days)

- **$89/mo** (bundle discount)

### Add-on 1 — Biweekly Poop Scoop

- **+$35/mo (1 dog)**
- **+$15/mo each additional dog**

### Add-on 2 — Bin Wash (2 bins)

- **Monthly: +$25/mo** (wash both bins 1×/month)
- **Quarterly: +$45/quarter** (wash both bins 1×/quarter)

### Common bundles (for marketing simplicity)

- Full valet bundle + biweekly scoop (1 dog): **$119/mo**
- Full valet bundle + biweekly scoop (1 dog) + monthly bin wash: **$139/mo**

### One-time

- “Catch-up” poop cleanup (if yard is heavy): **+$20–$50** (quote after seeing yard/photos)

Notes:

- If asked “why pay for a 5-minute task?”: you’re paying for **never thinking about it**, consistency, confirmations, and avoiding missed pickups / hassle.
- Keep pricing simple on flyers: show 2–3 items max and “text for details.”

---

## 5) Customer Rules (operational boundaries)

- **Time windows, not exact times.** We promise “out by” and “returned by” windows.
- **Access required:** bins must be accessible (side yard, gate code, etc.).
- **Dog safety:** dogs must be secured for poop cleanup; if not safe, poop portion is skipped that cycle.
- **City pickup is not our responsibility:** if the city misses pickup, we still complete our bin-handling steps as applicable.
- **Locked gate / blocked access:** service may be skipped for that visit; no refund for missed access.
- **Weather:** service proceeds unless unsafe (dust storms, lightning, etc.).

### Bin-out / bin-in standards (so customers know what to expect)

- If bins are **overfilled** or lids cannot close, we still roll them out/in, but we don’t rebag/redistribute household trash.
- If bins contain **hazardous waste** (paint, chemicals, needles), we do not touch contents; valet may be paused until resolved.
- If bins are stored behind multiple obstacles (cars blocking, locked garage), customer must make access easy.

### Included “Freshen” standard

- Quick deodorizer spray after return.
- Not a “wash,” not a disinfecting guarantee, and not a pest-control service.

### Bin Wash add-on standards

Requirements:

- Customer provides **hose/spigot access**.
- Bins are **empty after pickup** (normal residue is fine).
What’s included:
- Rinse + quick scrub + deodorize.
What’s not included (unless you explicitly add it later):
- Deep decontamination, mold remediation, pest treatment, or guaranteed odor elimination.

---

## 6) Minimum term + cancellation policy (recommended)

- **Autopay monthly**
- **Minimum term:** `MIN_TERM_WEEKS` weeks (“route setup”)
- After minimum term: cancel anytime with `CANCEL_NOTICE_DAYS` days notice

Recommended wording:
> “Autopay monthly. `MIN_TERM_WEEKS`-week minimum (route setup). After that, cancel anytime with `CANCEL_NOTICE_DAYS` days notice.”

### Payment failure rule (recommended)

- If payment fails, service is paused after **48 hours** until paid.

---

## 7) Signup Flow (simple + repeatable)

Collect by text:

- Name + phone
- Address + pickup day(s)
- Where bins are stored + any gate code
- Which plan + number of dogs
- Special instructions (dog schedule, gate location)

Then:

1) Confirm plan + price + `BIN_OUT_RULE` + minimum term
2) Send payment link / instructions (`PAYMENT_METHOD`)
3) Confirm start date (“starts next pickup cycle”)
4) Add to calendar + spreadsheet tracker

### Recommended Google Form fields (if used)

- Name
- Phone
- Address
- Trash pickup day (`TRASH_PICKUP_DAY`)
- Recycle pickup day (`RECYCLE_PICKUP_DAY`)
- Where bins are stored
- Gate code (if any)
- Plan selection (Trash / Recycle / Full Bundle + add-ons)
- Dogs (count + any notes)
- Agreement checkbox (minimum term + access + dog safety)

---

## 8) Operating Workflow

### Weekly

- Trash: bin-out run (`BIN_OUT_RULE`) + bin-return run (by `BIN_RETURN_BY`)
- Recycle: bin-out run (`BIN_OUT_RULE`) + bin-return run (by `BIN_RETURN_BY`)

### Biweekly

- Poop cleanup on `POOP_CLEAN_DAY`

### Monthly / Quarterly (if Bin Wash sold)

- Schedule bin wash for a consistent week (e.g., first week of month) to reduce confusion.

### Tracking (suggested)

- Use a simple sheet: Name, Address, Pickup Day, Gate Code, Plan, Dogs, Notes, Status, Paid Through
- Use recurring calendar reminders grouped by day

---

## 9) Customer Communication (text templates)

### New lead response

“Yep — trash valet is $49/mo, recycle valet is $49/mo, or both days for $89/mo (autopay, 8-week minimum). Biweekly poop scoop is +$35/mo for 1 dog. What’s your address and your trash + recycle pickup days?”

### Confirmed signup

“Got you set up. Starting this week. We’ll text confirmations: Out ✅ / In ✅. For poop cleanup, we come every other `POOP_CLEAN_DAY`.”

### Missed access

“Couldn’t access bins/yard today (gate locked / dog out). We’ll resume next scheduled service.”

### Referral ask

“If a neighbor signs up, I’ll take $25 off your next month — just have them text me your name.”

---

## 10) Marketing Copy (ready to paste)

### One-sentence offer

“We take your trash + recycle bins to the curb and bring them back every pickup day — set-and-forget on autopay.”

### Nextdoor / Facebook post (short)

“East Mesa neighbors — I run `BUSINESS_NAME`. We take bins out + bring them back in every pickup day (trash and/or recycle). Trash $49/mo, Recycle $49/mo, both $89/mo (autopay, 8-week minimum). Optional biweekly poop scoop +$35/mo. Text `PHONE_NUMBER` with your address + pickup days to start.”

### Door hanger (short)

“`BUSINESS_NAME`: Bin valet (out + in). Trash $49/mo • Recycle $49/mo • Both $89/mo. Text `PHONE_NUMBER` to start.”

---

## 11) Positioning (especially for seniors)

This is **not** medical or personal care. Position as:

- “Curbside valet”
- “Convenience / property service”
- “Great for seniors, travel, busy schedules, injuries”

Avoid claiming:

- “Elder care”
- “Caregiving”
- Any medical or health-related claims

---

## 12) Basic “Customer Agreement” bullets (non-lawyer, plain language)

Include these points in any agreement draft:

- Service description (valet + optional poop add-on)
- Time windows (no exact times)
- Access + gate code requirements
- Dog safety requirements
- Missed access policy
- Payment terms (monthly autopay)
- Minimum term + cancel notice
- Limits of responsibility (city pickup, damaged/overfilled bins, hazardous waste, aggressive animals)

---

## 13) FAQs (short)

- **Do you service my pickup day?** Yes (no zones), but we use service windows.
- **Can you do night-before instead of morning-of?** Only if `BIN_OUT_RULE` is set to night-before.
- **Do you haul poop away?** Default is bag + place in your trash bin.
- **Can I pause for vacation?** Optional policy; if offered, define minimum notice and whether billing pauses.
