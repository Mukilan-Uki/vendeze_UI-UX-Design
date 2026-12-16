# Vendeze product and UI reference

Use this guide to design future screens without the old application or database. It captures the intended experience from the earlier account, vendor, event, booking and marketing workflows. Some flows exist only as designs. See the [current prototype guide](../README.md) for what works today and the [sample catalog](SAMPLE-CATALOG.md) for content.

## 1. Audience and navigation

The marketplace starts in Batticaloa, Sri Lanka. Use LKR for prices, local event dates and times, and clear labels for per-person or flat prices. Keep a way back to the current event, saved vendors, holds, bookings, notifications and account.

| Visitor | Intended views and actions |
| --- | --- |
| Guest | Browse, search and inspect profiles. Preserve the selected vendor, event, hold list and return destination through the sign-in prompt. |
| Customer | Plan events, save and compare vendors, ask questions, choose packages, review holds, request bookings and see personal updates. |
| Vendor | Manage the linked business, prices, portfolio, availability and income. See and answer only requests addressed to that business. |
| Admin | Manage the community, vendor listings, role changes, promotions and broadcasts. |
| Developer | Preview configuration and content, manage demo data and access the administrative views intended for staff. |

The preview lets designers visit every role. A future account menu should present only the actions for the active role. Keep saved vendors, holds and bookings distinct. A heart expresses interest, a hold temporarily reserves a date, and a request awaits a response.

## 2. Account and event forms

| Screen | Fields and interaction details |
| --- | --- |
| Sign in | Email, password with visibility toggle, submit, registration, guest browsing and sign out from the account menu. Show pending, invalid credentials and offline states. Google, Apple and sample account pickers were alternate designs. |
| Register | Choose customer or vendor. Collect full name, email, Sri Lankan phone, password and agreement to terms and privacy. Staff roles are internal. Show field errors, duplicate email with a sign-in link and a password checklist. |
| Vendor registration | Also require business name and one service category. Start with an editable listing and a “New” label until there are reviews. |
| Account profile | Name, avatar or initials, email, phone, role, membership date, linked business when applicable, support and sign out. |
| Event | Event name, occasion, date, start time, exact guest count and venue name or address. Support create, edit and selecting the active event. Keep an event ID and customer ID so related services stay together. |

Earlier form rules for future mockups

- Trim names and email. The earlier registration form allowed 2–60 characters for a full name and up to 60 for a business name. Its password checklist required eight or more characters, uppercase, lowercase and a digit. The other account implementation required only the minimum length.
- Accept a local phone starting with 0 and nine more digits, or 94 or +94 followed by nine digits. Ignore spaces, hyphens and parentheses. Show the normalized phone at checkout.
- Offer Wedding, Engagement, Birthday, Kovil Festival, Corporate and Other. Require a name (up to 80 characters), type, date today or later, time, 10–5,000 guests and a location (up to 120 characters). The current guest ranges need an exact count before per-person quotes can be calculated.
- After creating an event, return to the selected service or show all services. After editing, recheck the date and recalculate affected estimates. Show the countdown, guest count, checklist and progress across six categories. A missing date means availability is unknown.

## 3. Discovery and vendor detail

Each category has a stable key, display name, short description and icon. Keep the category key independent of the label.

| Key | UI label | Services to show |
| --- | --- | --- |
| `photo` | Photography | Wedding, engagement and festival coverage, galleries, albums and drone options |
| `catering` | Catering | Menus, buffets, live counters and sweets, usually priced per guest |
| `venue` | Venues | Halls, gardens, convention centers, capacity and parking |
| `makeup` | Beauty | Makeup, hair, saree draping, trials and mehendi |
| `sound` | Music | DJ, live bands, nadaswaram, PA systems and lighting |
| `decor` | Decor & flowers | Stages, floral designs, thoranam and entrance styling |

- **Home** — category shortcuts, event summary, featured vendors, search, optional active ads and a dismissible welcome message.
- **Search** — match vendor name, area, description and category. Filter by service, area, maximum estimated cost and availability on the event date. Sort by rating with review count as a tiebreaker, review count or estimated cost in either direction. Provide clear filters and an empty state.
- **Listing** — vendor ID, business name, category, area, cover photo, blurb, rating, review count, starting price, price unit and save action. Use active, paused, downgraded and suspended states in management views. Exclude suspended listings from public results.
- **Profile** — add a gallery with project titles, package options, customer feedback, availability, save, share, request or hold action and similar vendors. A package has an ID, name, price, inclusions and a flag for balance after delivery. Show which option is selected and its estimated total.
- **Conversation** — one thread per customer and vendor, sender, time, text and optional price offer. Show a per-guest label where applicable. A proposed amount becomes a quote only after agreement.

## 4. Holds, checkout and booking status

1. Check the selected vendor on the event date. Distinguish blocked dates, another customer’s active hold, confirmed bookings, the customer’s own hold and an available date. Offer alternatives if availability changes while reviewing the order.
2. Track the customer, vendor, event, chosen package, hold time and expiry. A hold lasts 24 hours. Display held, confirmed, released or expired. Repeating the same selection should avoid duplicates. The older customer flow allowed one vendor per category, with a swap notice when replacing a selection and Undo after removal.
3. In the hold list show event details, each package, unit price, quantity or guest count, line total, savings, total and time remaining. Provide remove, swap and add another service. Suggest up to two available alternatives per category, ranked by rating. A suggestion does not reserve a backup.
4. Require an event and a nonempty valid hold list for checkout. Prompt guests to sign in and return with their choices. Review contact name, mobile, event, requests for the vendor, packages and price breakdown. Show a sending state and prevent duplicate submissions.
5. Display a shared reference, individual vendor requests, event summary and links to My bookings and Add to calendar. Group bookings by reference with each vendor’s response, package, date and financial breakdown. Provide upcoming, past and empty views.

**Two status fields matter.** The booking lifecycle is pending, confirmed, completed or cancelled. Vendor responses are awaiting reply, accepted or declined, with a response time. One vendor’s decision should only update its own line. Keep the source (app or outside booking) and record when the booking was created.

### Pricing example for future designs

The earlier customer interface used these rules. The current request preview does not take payment.

| Step | Calculation |
| --- | --- |
| Service total | Selected package or agreed quote. Multiply a per-guest rate by the event’s guest count. Use the same estimate for budget filtering. |
| Bundle | One category gets no discount, two get 5%, three or more get 10%. Round the discount to whole rupees and deduct it from the subtotal. |
| Advance | 25% of the discounted total, rounded to the nearest LKR 100 in the earlier UI. Show the rest due on the event date or after delivery for eligible packages. |
| Full payment | The full total now and zero remaining. Keep amount, paid and due per booking and reconcile rounding across vendors. |

Example with two services for 100 guests. Catering at LKR 1,200 per guest plus a venue at LKR 80,000 gives LKR 200,000. The 5% discount saves LKR 10,000. The total is LKR 190,000, with LKR 47,500 as the advance and LKR 142,500 remaining.

**Decisions to confirm before live integration.** The previous Java checkout used the vendor’s starting price, applied 25% to each line to two decimals and immediately confirmed bookings. The customer UI used selected prices, guest counts, bundle discounts and a separate vendor decision. The old event record also omitted guest count. Confirm which totals, rounding and confirmation rules apply before displaying a binding quote or a successful payment. The current demo only previews a request.

## 5. Vendor workspace and notifications

| View | What to display |
| --- | --- |
| Dashboard | Pending requests, upcoming jobs, profile views, completion, review count, average rating, success rate and income. Separate app bookings from outside jobs. |
| Job detail | Reference, customer name and mobile, event, date, start time, guest count, venue, selected package, note, amount, paid and due. The earlier job design showed a 24-hour reply timer, separate from hold expiry. |
| Response | Accept or confirm a decline. Update the job status and notify the customer. On decline, offer replacements. Show a clear state for requests already answered. |
| Calendar | Upcoming events, block and unblock dates and add outside work by event name, date and amount. Keep private income out of public profiles. |
| Business profile | Edit business name, category, area, summary, price and unit. Manage portfolio media, project titles and dates, packages, inclusions and message threads. |
| Notifications | Icon, title, text, timestamp, read state, audience, optional recipient and booking or job reference. Show personal and role-wide messages, unread count, mark all read and an empty state. |

Link new requests to the relevant vendor job. Link vendor decisions and payment updates to the relevant customer booking. Welcome messages belong after registration. The earlier design included optional device alerts, permission states and an in-app fallback. The prototype does not deliver alerts to other devices.

## 6. Staff tools

- **Overview** — counts for members, active vendors, bookings, pending reviews and complaints, plus recent activity. Use sample labels when numbers are illustrative.
- **Members** — search by name or email. Show role, join date, status and linked vendor. Include role editing, confirmation, missing member and invalid role states. Password reset was an earlier mock action.
- **Vendor directory** — search by business or category. Show area, category, owner, review count, status and actions to inspect, suspend or restore. An activity record can show who took an action, the target and the time.
- **Marketing** — create or remove ads with a label, text and active flag. Preview an optional welcome popup with title, body, button label and enabled state, once per customer session. Compose a title and message for customers or vendors, preview the audience and show sent history. The earlier UI used limits of 140 characters for an ad and 120 for a broadcast title.
- **Developer** — preview hero copy, ad content, demo settings and motion preferences. State exactly which local data a reset will clear.

## 7. Further ideas and interaction states

Earlier sketches also explored optional planner assistance, backup promotion, occasion-specific styling, complaints and checking a plan for capacity or setup conflicts. These are ideas for review, not active roles or guaranteed services.

For each future screen, cover loading, empty results, unavailable data, retry, success and permission states where relevant. Preserve unfinished selections on return. Support keyboard navigation, visible focus, labeled icon controls, inline errors, reduced motion and clear text for status indicators.
