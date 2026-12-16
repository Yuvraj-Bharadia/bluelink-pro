# BlueLink Pro

1. Project Summary

Build BlueLink, a two-sided marketplace web app connecting Clients with Workers (blue-collar / skilled-trade service providers) for on-demand and scheduled bookings. Model the UX quality bar on Uber (booking flow), Fiverr (worker profiles/search), and Airbnb (browsing, trust signals, reviews).

Two roles only: client and worker. Every account has exactly one role, chosen at signup, with fully separate dashboards, navigation, and permissions. Admin is a third, non-self-service role (seeded manually / via Supabase, not through public signup).

2. Tech Stack (explicit, do not substitute silently)

Frontend: React + Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui + Framer Motion + lucide-react

Backend: Supabase (Postgres, Auth, Storage, Realtime, Edge Functions)

Payments: Stripe (Connect for worker payouts — flag this explicitly to Lovable since standard Stripe alone can't pay out workers)

Maps: Mapbox GL JS (cheaper/easier quota than Google Maps for MVP; note this choice explicitly so Lovable doesn't mix both)

Calendar: FullCalendar (React wrapper)

Notifications: Supabase Realtime for in-app; Resend or Supabase's email integration for transactional email

Hosting: Vercel (frontend), Supabase (backend) — both must run with only environment variables, no other infra

State clearly to Lovable: "If any of the above is impractical inside Lovable's environment, tell me which piece and propose the closest supported alternative before building — do not silently swap technologies."

3. Design System

Palette: white background, primary blue (#2563EB-ish — pick one and use design tokens, not ad hoc hex), dark gray text (#1F2937-ish), semantic success/warning/error colors

Rounded corners (rounded-xl/2xl on cards), soft layered shadows, generous whitespace

Motion: Framer Motion for page transitions, modal enter/exit, list item stagger — subtle, under 300ms, never blocking interaction

Light glassmorphism only on: navbar-on-scroll, modal overlays, hero section overlay cards — not on data-dense dashboard tables

Full dark mode via Tailwind dark: classes and a theme toggle stored per-user

Skeleton loaders for every async list/card (bookings, search results, messages) — never a bare spinner on a full page

Empty states: every list/table needs a designed empty state with an icon, one line of copy, and a CTA where relevant (e.g., no bookings yet → "Browse workers")

Typography: one display font for headings, one for body — define as Tailwind theme extension, not inline styles

4. Data Model

Give Lovable the schema directly rather than describing it in prose — this is the single highest-leverage addition over a feature list, since it forces concrete relationships instead of vague nouns.

users
  id (uuid, pk, = auth.users.id)
  role (enum: client | worker | admin)
  email, phone
  full_name
  avatar_url
  created_at, updated_at
  is_active (bool)

clients
  user_id (fk -> users.id, pk)
  preferred_payment_method_id (fk -> payment_methods.id, nullable)
  default_address_id (fk -> addresses.id, nullable)

workers
  user_id (fk -> users.id, pk)
  gender, age, nationality
  bio (text)
  years_experience (int)
  hourly_rate (numeric), daily_rate (numeric)
  languages (text[])
  verification_status (enum: unverified | pending | verified | rejected)
  trust_score (numeric, computed/cached)
  profile_completion_pct (int, computed)
  current_lat, current_lng (nullable, for live location)
  response_time_minutes_avg (numeric, cached)
  is_available_now (bool)

worker_documents
  id, worker_id (fk), type (enum: id | police_clearance | certificate | license | resume)
  file_url, status (enum: pending | approved | rejected), reviewed_by (fk -> users), reviewed_at

categories
  id, name, slug, icon, parent_category_id (nullable, for subcategories)

worker_categories (join table)
  worker_id, category_id

skills
  id, name
worker_skills (join table)
  worker_id, skill_id

portfolio_items
  id, worker_id, image_url, caption, sort_order

addresses
  id, owner_id (fk -> users), label, line1, line2, city, lat, lng, is_default

availability_rules
  id, worker_id, day_of_week, start_time, end_time, is_recurring
availability_exceptions
  id, worker_id, date, is_blocked (holiday/vacation), reason

bookings
  id, client_id, worker_id, category_id
  status (enum: pending | accepted | rejected | worker_on_the_way | arrived
          | in_progress | completed | cancelled | refunded)
  scheduled_start, scheduled_end
  address_id, notes, photo_urls (text[])
  price_estimate, price_final
  is_instant_booking (bool), is_emergency (bool)
  created_at, updated_at
booking_status_history
  id, booking_id, status, changed_at, changed_by

payments
  id, booking_id, client_id, worker_id
  amount, platform_fee, worker_payout
  method (enum: card | apple_pay | google_pay | wallet | cash)
  status (enum: pending | held_escrow | released | refunded | failed)
  stripe_payment_intent_id
invoices
  id, booking_id, payment_id, pdf_url, issued_at

wallets
  user_id (fk), balance, updated_at
wallet_transactions
  id, wallet_id, type (enum: credit | debit | withdrawal | referral_bonus)
  amount, related_booking_id (nullable), created_at

reviews
  id, booking_id, client_id, worker_id
  rating_overall, rating_cleanliness, rating_professionalism,
  rating_punctuality, rating_communication
  comment, worker_reply, created_at

conversations
  id, client_id, worker_id, booking_id (nullable), created_at
messages
  id, conversation_id, sender_id, type (enum: text | image | document | voice | location | booking_card)
  content, file_url, created_at, read_at

favorites
  id, client_id, worker_id, created_at

call_requests
  id, booking_id/conversation_id, requested_by, status (enum: pending | accepted | declined | ended)
  channel_token, started_at, ended_at

notifications
  id, user_id, type, title, body, is_read, related_entity_type, related_entity_id, created_at

reports_disputes
  id, booking_id, raised_by, reason, evidence_urls (text[]), status (enum: open | under_review | resolved), resolution_notes

admin_logs
  id, admin_id, action, target_type, target_id, created_at

coupons
  id, code, discount_type, discount_value, expires_at, usage_limit
referrals
  id, referrer_id, referee_id, reward_status

Instruct Lovable: "Generate this schema with proper foreign keys, indexes on all foreign key columns and on bookings.status, bookings.scheduled_start, and workers.current_lat/current_lng (for geo queries), and enable PostGIS or a lat/lng bounding-box query if PostGIS isn't available, for radius search."

5. Row-Level Security (do not skip this)

Explicitly tell Lovable to implement RLS policies, not just app-level checks:

Clients can only read/write their own bookings, payments, addresses, favorites, conversations.

Workers can only read bookings assigned to them and update status within allowed transitions (see state machine below).

Workers can only edit their own profile, documents, availability, portfolio.

Messages: only participants of a conversation can read/write.

Worker documents (ID, police clearance): readable only by the worker who owns them and by admin — never public, never by clients.

Reviews: only the client on a completed booking can create a review for that booking, exactly once.

Admin role bypasses via a separate service-role-gated set of policies, not by weakening client/worker policies.

6. Booking State Machine

Give Lovable the explicit transition table instead of a flowchart of words, so illegal states can't be reached:

pending        -> accepted (worker), rejected (worker), cancelled (client)
accepted       -> worker_on_the_way (worker), cancelled (client, w/ policy), cancelled (worker, w/ penalty)
worker_on_the_way -> arrived (worker)
arrived        -> in_progress (worker)
in_progress    -> completed (worker, requires client confirmation OR auto-confirm after N hours)
completed      -> refunded (admin only, via dispute resolution)
[any pre-completed state] -> cancelled (subject to cancellation window rules)

Every transition must: write to booking_status_history, fire a notification to the other party, and update any live-tracking UI via Supabase Realtime.

7. Page-by-Page Specification

Public

/ — Landing page: hero + search bar, popular categories grid, "how it works" (3-step), trust stats (workers verified, jobs completed, cities), testimonials carousel, "Become a Worker" CTA band, footer (legal, help center links, language switcher)

/search — Results grid/list toggle + map split view, filter sidebar (category, price range, rating, distance, verified only, available now, language), sort dropdown

/worker/[id] — Public worker profile (see Section 8)

/help, /terms, /privacy, /faq

Auth

/signup — role selection first (Client / Worker), then form; email+password and Google OAuth

/login, /forgot-password, /verify-email

/onboarding/client — address, payment method, profile photo

/onboarding/worker — the full multi-step worker profile (photo, bio, categories, skills, rates, availability, document uploads) with a persistent progress bar tied to profile_completion_pct

Client (all under /dashboard/client/...)

overview — upcoming booking card, quick-book widget, recent activity, favorite workers row

bookings (tabs: upcoming / past / cancelled) — each row expandable to status timeline

bookings/[id] — live status, map if en route, chat, cancel/reschedule actions

messages — conversation list + thread view

favorites

payments — saved methods, wallet, coupons

invoices

calendar — FullCalendar view of upcoming bookings

settings — profile, addresses, notifications, language, dark mode

Worker (all under /dashboard/worker/...)

overview — today's jobs, this week/month earnings chart, pending requests count, rating summary

requests — accept/reject/suggest-new-time queue

jobs (tabs: upcoming / in progress / completed) mirroring booking state machine

earnings — charts (weekly/monthly), payout history, wallet withdraw flow

availability — weekly recurring hours editor + exceptions/vacation calendar + max-bookings-per-day setting

profile — edit public profile, portfolio manager, documents/verification status

reviews — list with reply capability

messages

analytics — response rate, cancellation rate, completion rate, repeat-client rate

Admin (/admin/..., separate auth guard, not linked from public nav)

users, workers (verification queue with document viewer + approve/reject), bookings, payments, disputes (evidence viewer, resolution action), reviews (moderation), categories, analytics (platform-wide charts), coupons

8. Worker Profile Page — Component Detail

Tell Lovable to build this as the highest-polish page in the app since it's the conversion point:

Header: photo, name, verification badge, rating (avg + count), "Response time: ~X min", distance from viewer (if client is logged in and has location)

Tabs: About / Services & Pricing / Portfolio / Reviews / Availability

Sticky sidebar (desktop) / sticky bottom bar (mobile): price range, "Book Now" (instant, if worker allows), "Send Request" (if not), "Message", "Request Call", heart icon (favorite), share icon

Availability tab embeds a read-only calendar showing open slots

Reviews tab shows the 4 sub-ratings as small bars plus overall stars, paginated, with worker replies inline

9. Search & Map

Filter state lives in the URL query string (shareable/bookmarkable searches)

List and map stay in sync: hovering a list card highlights its map pin; clicking a pin scrolls to and highlights its card

"Search this area" button appears when the user pans the map, instead of auto-refetching on every pixel of movement

Radius search implemented via lat/lng bounding box (or PostGIS ST_DWithin if available) — do not attempt this client-side over the full worker table

"Open now" filter computed server-side from availability_rules + availability_exceptions, not just is_available_now, since that flag alone can go stale

10. Messaging & Calls

Realtime via Supabase Realtime channels keyed by conversation_id

Typing indicator and read receipts as ephemeral presence state, not persisted rows, to avoid bloating the messages table

Voice notes and images/documents go to Supabase Storage with signed URLs, not public buckets

Calling: never expose raw phone numbers. Implement as a call-request workflow: client requests → worker notified → on accept, generate a short-lived masked communication channel (e.g., a Twilio proxy number pair, or in-app WebRTC voice as a next-phase upgrade). Tell Lovable explicitly: "If Twilio isn't wired up yet, stub this as a 'Call requested — connecting...' state with a TODO marker for the Twilio integration, rather than silently exposing a real phone number."

11. Payments & Payouts

Client pays via Stripe at booking time (or on completion, per your policy — pick one and state it: recommend authorize on booking, capture on completion to reduce disputes)

Escrow behavior: payments.status = held_escrow until client confirms completion or the auto-confirm window elapses, then released

Worker payouts require Stripe Connect (Express) onboarding per worker — flag to Lovable that a plain Stripe account cannot pay out third parties, so worker onboarding must include a Connect onboarding step before a worker can accept paid (non-cash) bookings

Cash-after-service bookings skip Stripe entirely but still generate an invoice and still require a completion confirmation to trigger the review prompt

Refunds: admin-initiated from the disputes panel, calling Stripe's refund API, and writing a refunded status + wallet adjustment if partially covered by wallet credit

12. Notifications

Event → Notification map to give Lovable explicitly (don't leave this to inference):

New booking request → worker

Booking accepted/rejected/rescheduled → client

Worker en route / arrived → client

Job completed → client (review prompt) and worker (payout pending)

New message → recipient (only if they're not actively viewing that thread)

Payment received/released → worker

Verification approved/rejected → worker

Dispute opened/resolved → both parties

Promo/coupon → opt-in only, respect a notification-preferences table

13. Non-Functional Requirements

Accessibility: semantic HTML, ARIA labels on icon-only buttons, focus states visible, keyboard-navigable modals and menus, color contrast AA minimum

Performance: paginate/infinite-scroll all lists (bookings, messages, search results) — never fetch unbounded tables

i18n: structure all UI copy through a translation layer from day one (English, Arabic, Hindi, Urdu) even if only English is fully translated at first — Arabic requires RTL layout support, so use logical Tailwind properties (ms-/me- not ml-/mr-) throughout

Security: rate limiting on auth endpoints, CAPTCHA on signup, file type/size validation on all uploads, signed URLs for private storage buckets, RLS as the source of truth (not just UI-level hiding)

Error/empty/loading states: required on every data-fetching component, not optional polish

14. Explicit Instructions to Lovable

Include this verbatim as closing instructions in your prompt:

Build this as a real, working application — not placeholder UI with mock data wired to nothing. Where a third-party integration (Stripe Connect, Mapbox, Twilio, Resend) requires an API key you don't have, build the full integration code path and clearly mark the exact environment variables needed, rather than hardcoding fake data silently. If any requested feature genuinely cannot be done in this environment, say so explicitly and propose the closest alternative rather than quietly omitting it. Prioritize a working core loop (search → book → pay → complete → review) end-to-end before polishing secondary features like AI recommendations or badges.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://bluelink-pro.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/5ce407c0-8b20-406c-9a2c-8e81e8a2afbd).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
