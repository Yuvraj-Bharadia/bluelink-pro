# BlueLink: Calendar-Driven Booking, Skills, Reviews, Maps & Contact

Large upgrade delivered in priority order, built on the existing schema and design system. Nothing existing gets thrown away — bookings, requests, jobs, and the admin console keep working.

## 1. Worker availability calendar and booking system (highest priority)

- New **calendar events** store covering three kinds of blocks: platform bookings, worker-added external jobs (WhatsApp/offline), and time-off blocks.
- Worker calendar page rebuilt as a week view with colour-coded slots: green available, red booked, grey unavailable, amber pending request. Month view kept as a toggle.
- **Add external job** dialog: title, customer name, service, date, start/end, location, notes, source (WhatsApp / external). Instantly blocks the slot.
- **Block time** for holidays and time off, plus recurring weekly availability (existing availability editor folded into the calendar page).
- **Double-booking prevention enforced in the database**: a booking or external job that overlaps an existing accepted block is rejected by a server-side check, not just the UI. Accepting, declining, cancelling, or completing a job updates availability automatically and in real time.

## 2. Slot-based booking request flow

- Public worker profile gains an **availability picker**: reads recurring hours minus booked/blocked time and shows real bookable slots for the next few weeks.
- The customer picks a slot, chooses the service, adds details, and submits — the request lands in the worker's Requests page and the slot is held as pending.
- Accept → confirmed booking on the calendar, slot locked. Decline/expire → slot released.

## 3. Expanded services and multi-skill profiles

- Category tree seeded with the full list (academic tutoring subjects, childcare, pet care, elderly and personal assistance, events, creative and media, admin/virtual, delivery and errands, home services, tech support, coaching and lessons, professional services, and more), grouped under parent categories.
- Worker profile editor: multi-select categories plus free-text **custom skills** they can add themselves.
- Search filters by parent category, specific sub-category, and skill keyword.

## 4. Reviews and ratings

- Review is tied to a specific completed booking; one review per booking per customer, enforced in the database.
- Only the customer on a completed booking can review it; the booking is flagged as reviewed afterwards.
- Worker rating average and count recalculated automatically on every review.
- Worker profile shows overall stars, review count, star breakdown, individual reviews with the job's service, and worker replies.
- Worker can reply once to each review.

## 5. Location and Google Maps

- Workers define **service areas**: named areas plus a centre point and radius; a "home base" flag stays private. Exact addresses are never exposed publicly — only area names and radius circles.
- Customers set or detect their location; search sorts and filters by proximity and shows approximate distance.
- Worker profile shows a map with the service-area circles and an "open in Google Maps" link.
- Requires the **Google Maps connector** — I will prompt you to connect it. Until then location works with saved coordinates and distance sorting, without the visual map.

## 6. Google authentication

- Google sign-in and sign-up buttons on the auth page, using Lovable's managed Google provider (no key setup for you), plus account linking for existing email accounts.

## 7. Two contact options

- **Contact through app** (default): the booking/request form above. The worker's email is never shown to the customer.
- **Email notification** to the worker's registered address with customer name, service, date, time, message, area, and a link to accept/decline in the dashboard. Requires an email sender domain you own — I'll show the setup step when we get there; the in-app request works regardless.
- **WhatsApp (optional)**: worker toggles "Show my WhatsApp contact" in profile settings and stores a number. If enabled, a WhatsApp button appears on the profile and opens a prefilled chat; if not, the number stays private and is never sent to the browser.

## Technical notes

- New tables: `calendar_events`, `service_areas`, `booking_requests`, `worker_custom_skills`; new columns on `workers` (whatsapp number + public flag, base lat/lng/radius) and `bookings` (reviewed flag).
- Row-level security on every new table: workers manage only their own calendar, areas, and requests; customers see only their own requests; WhatsApp numbers exposed publicly only through a view that respects the visibility flag.
- Overlap and time validation run in Postgres (exclusion/trigger checks), so a malicious client cannot double-book.
- Realtime enabled on calendar events and booking requests so both dashboards update live.
- Distance uses the existing Haversine helper, extended for service areas.

## Build order

1. Migration: calendar, service areas, requests, review constraints, worker fields, expanded categories.
2. Worker calendar + external jobs + blocking + double-booking guard.
3. Public slot picker + request flow + worker request accept/decline wiring.
4. Multi-skill profile editor + expanded search filters.
5. Review flow on completed bookings + profile review display + replies.
6. Google auth, location/maps, WhatsApp toggle, email notifications.
