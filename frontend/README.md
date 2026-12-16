# Vendeze frontend

Vendeze is a responsive event marketplace prototype for Batticaloa, Sri Lanka. Open [src/index.html](src/index.html) directly or serve the **src** folder as a static website. No build, package install, network connection, API or database is required. The examples below use the local preview on port 8001.

## Review the designs

Open [All workspaces](http://127.0.0.1:8001/#/views) from the landing page footer to jump between customer, vendor, account and staff designs. The preview opens with a sample customer and an event for 100 guests.

The live planner at the top of the [landing page](http://127.0.0.1:8001/) updates the current event checklist. You can also visit [Features](http://127.0.0.1:8001/#features), [Services](http://127.0.0.1:8001/#services), [How it works](http://127.0.0.1:8001/#how), [Pricing](http://127.0.0.1:8001/#pricing) and [FAQ](http://127.0.0.1:8001/#faq) directly. In Pricing, change the guest count and choose **Try this event** to review the same estimate at checkout.

| Area | Screens |
| --- | --- |
| Marketplace | [Home](http://127.0.0.1:8001/), [Directory](http://127.0.0.1:8001/#/explore), [Sample profile](http://127.0.0.1:8001/#/vendor/fern-house), [Saved](http://127.0.0.1:8001/#/saved), [Compare](http://127.0.0.1:8001/#/compare) |
| Event | [Planner](http://127.0.0.1:8001/#/plan), [Edit](http://127.0.0.1:8001/#/plan-edit), [New event](http://127.0.0.1:8001/#/plan-edit/new), [Holds](http://127.0.0.1:8001/#/holds) |
| Customer | [Checkout](http://127.0.0.1:8001/#/checkout), [Confirmation](http://127.0.0.1:8001/#/confirmation), [Bookings](http://127.0.0.1:8001/#/bookings), [Past bookings](http://127.0.0.1:8001/#/bookings?past=1), [Messages](http://127.0.0.1:8001/#/messages) |
| Accounts | [Sign in](http://127.0.0.1:8001/#/login), [Register](http://127.0.0.1:8001/#/register), [Vendor signup](http://127.0.0.1:8001/#/register?role=vendor), [Profile](http://127.0.0.1:8001/#/account), [Notifications](http://127.0.0.1:8001/#/notifications) |
| Vendor | [Overview](http://127.0.0.1:8001/#/vendor-dashboard), [Requests](http://127.0.0.1:8001/#/vendor-jobs), [Calendar](http://127.0.0.1:8001/#/vendor-calendar), [Business editor](http://127.0.0.1:8001/#/vendor-profile), [Messages](http://127.0.0.1:8001/#/vendor-messages) |
| Staff | [Overview](http://127.0.0.1:8001/#/admin), [Members](http://127.0.0.1:8001/#/admin/users), [Vendors](http://127.0.0.1:8001/#/admin/vendors), [Inspect listing](http://127.0.0.1:8001/#/admin/listing/fern-house), [Marketing](http://127.0.0.1:8001/#/admin/marketing), [Developer settings](http://127.0.0.1:8001/#/developer) |

## Try a complete booking

1. Open **Checkout** with no holds and choose **Create a sample checkout**. It creates a separate event with a hall and per-guest catering. Alternatively, browse vendors and choose **Hold for 24 hours** on a package. Adding another vendor in the same category replaces that category’s hold.
2. The sample total for 100 guests is LKR 190,000 after a 5% discount. Compare the LKR 47,500 advance with full payment. Use **Send demo request**.
3. On the confirmation, choose **View as vendor** beside one service. Accept or decline it. Return to the customer workspace from the menu, then open **Bookings** or **Notifications**. Each vendor responds independently.
4. In Messages, switch between **Vendor view** and **Customer view** to send and agree to a quote. On Vendor overview, choose a different business to inspect its own calendar and requests.
5. For a new vendor account, add a package, complete the business details and check **Publish listing**. Use the admin directory to see how pausing or suspending affects discovery.

## Data and limitations

- Use fictional details. Role switching is open to anyone reviewing the design. Sign-in accepts a local account email and any demo password of at least eight characters. Passwords are discarded. Use **Continue with sample customer** for a shortcut.
- Accounts, uploads, availability, holds, quotes, requests, campaigns and preferences are simulated in one browser. The prototype takes no payments, sends no external messages and has no live authentication or cross-device synchronization. Use one tab for a walkthrough. The calendar action downloads an ICS file. The email link opens the device’s mail app.
- Data lives under `vendeze-preview-v1` in local storage. Keep the same browser and URL to retain it. Private mode, blocked storage or browser limits can affect persistence. Photos are limited to 450 KB each. Use **Developer settings → Reset demo data** to restore all examples and clear the previous `vendeze-saved` and `vendeze-jobs` choices.
- The business names, customer details, feedback and statistics are illustrative. Package prices are used for estimates. Dates use Sri Lanka time. See [Product requirements](docs/PRODUCT-REQUIREMENTS.md) for pricing rules, future decisions and optional features.

## Editing the frontend

| Source under src | Responsibility |
| --- | --- |
| [index.html](src/index.html) | Landing template, footer wordmark, shared dialog and script order |
| [scripts/catalog.js](src/scripts/catalog.js) | Six featured listings plus the 16 businesses from the [sample catalog](docs/SAMPLE-CATALOG.md) |
| [scripts/model.js](src/scripts/model.js) | Local state, relative dates, sample accounts, scheduling and notifications |
| [scripts/ui.js](src/scripts/ui.js) | Shared navigation, page layouts, form controls, icons and dialogs |
| [scripts/landing.js](src/scripts/landing.js) | Fixed header links, live event preview, animated counts, walkthrough and sample pricing |
| [scripts/marketplace.js](src/scripts/marketplace.js) | Discovery, profiles, comparisons and saved vendors |
| [scripts/planner.js](src/scripts/planner.js) | Events, holds, pricing, checkout, bookings and calendar export |
| [scripts/business.js](src/scripts/business.js) | Vendor overview, jobs, availability, business editor and shared conversations |
| [scripts/accounts.js](src/scripts/accounts.js) and [scripts/staff.js](src/scripts/staff.js) | Accounts, workspace index, staff management, campaigns and developer settings |
| [scripts/app.js](src/scripts/app.js) | Hash navigation, events, rendering and footer glow |
| [styles](src/styles) | Landing sections in landing.css, beam and planner in hero-image.css, navigation, fixed frame, footer and workspace styles in pages.css |

The design reference is [Papr](https://papr-landing.vercel.app/#pricing). [Geist and Geist Mono](https://vercel.com/font) are bundled locally with their [font licenses](src/assets/fonts).

The scripts are deferred in dependency order so the site also works when opened from disk. When changing the seed data, reset the demo in a disposable preview to load the new examples.

## Photos

The [local photos](src/assets/images) illustrate the UI. Original Unsplash image links are listed below.

[celebration](https://images.unsplash.com/photo-1519741497674-611481863552) · [venue](https://images.unsplash.com/photo-1519167758481-83f550bb49b3) · [photo](https://images.unsplash.com/photo-1537633552985-df8429e8048b) · [decor](https://images.unsplash.com/photo-1490750967868-88aa4486c946) · [catering](https://images.unsplash.com/photo-1555244162-803834f70033) · [sound](https://images.unsplash.com/photo-1501386761578-eac5c94b800a) · [makeup](https://images.unsplash.com/photo-1487412720507-e7ab37603c6f) · [party](https://images.unsplash.com/photo-1527529482837-4698179dc6ce) · [dance](https://images.unsplash.com/photo-1492684223066-81342ee5ff30) · [birthday](https://images.unsplash.com/photo-1530103862676-de8c9debad1d) · [couple](https://images.unsplash.com/photo-1511285560929-80b456fea0bc) · [dining](https://images.unsplash.com/photo-1464366400600-7168b8af9bc3) · [florals](https://images.unsplash.com/photo-1519225421980-715cb0215aed) · [beauty](https://images.unsplash.com/photo-1487412947147-5cebf100ffc2) · [music](https://images.unsplash.com/photo-1516280440614-37939bbacd81)
