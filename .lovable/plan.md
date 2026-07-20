# BlueLink — Plan & Stack Reconciliation

Before writing code, I need to flag stack items that don't fit Lovable's environment as you asked, then agree on a phased build. This is a multi-week scope; shipping it all in one turn would produce broken placeholder UI, which you explicitly told me not to do.

## Stack: what changes and why

| You asked | Lovable reality | Proposal |
|---|---|---|
| **Next.js App Router** | Lovable's React template is **TanStack Start** (Vite + file-based routing in `src/routes/`, server functions, server routes). Next.js is not supported. | Build on TanStack Start. Routing/SSR/server-functions map 1:1 to your page spec. |
| **Supabase** direct | Lovable Cloud *is* Supabase under the hood (Postgres, Auth, Storage, Realtime, Edge Functions all available). | Enable Lovable Cloud. Same DB/RLS/Storage/Realtime. |
| **Stripe + Stripe Connect payouts** | Lovable has built-in Stripe Payments (managed, no keys). **Connect Express for third-party payouts is NOT part of the managed integration** — it requires BYOK Stripe with your own account, Connect onboarding, and webhook wiring. | Phase 1: escrow-style charges via managed Stripe + cash-on-service. Phase 2: switch to BYOK Stripe once you're ready to onboard workers to Connect. I'll structure the payments table so the swap is isolated. |
| **Mapbox GL JS** | Available via the Mapbox connector (public token for GL JS in browser, secret token via gateway for geocoding). Google Maps connector is also available and often easier — but you asked for Mapbox, so Mapbox. | Connect Mapbox; do not mix with Google Maps. |
| **Twilio calls / masked numbers** | No Twilio connector. Would need BYOK Twilio secrets. | Stub `call_requests` flow end-to-end with a "Connecting…" state and clear `TODO: TWILIO_*` env markers, exactly as you specified. |
| **Resend email** | Available via connector (or Supabase Auth handles auth emails natively). | Use Supabase for auth emails; Resend connector for transactional (booking status, payouts). |
| **FullCalendar, Framer Motion, shadcn/ui, Tailwind, lucide** | All fine. | Use as-is. |
| **Vercel hosting** | Lovable publishes to its own Cloudflare-Workers-backed hosting. Same "env vars only, no other infra" property holds. | Publish via Lovable. |

If any of the above is a dealbreaker, tell me now and I'll adjust before touching code.

## Phasing (each phase is a working slice, not placeholders)

**Phase 1 — Foundation (this turn if you approve)**
- Enable Lovable Cloud.
- Design system: tokens in `src/styles.css` (blue primary, neutrals, dark mode, radii, shadows, typography pair), Tailwind logical props for RTL readiness.
- Full DB schema you specified (all tables, enums, FKs, indexes on `bookings.status`, `bookings.scheduled_start`, `workers(current_lat,current_lng)`, plus lat/lng bounding-box helpers — PostGIS if the extension is available in Cloud, otherwise bbox + Haversine in SQL).
- RLS policies for every table per your spec (clients, workers, messages, documents, reviews, admin via service role).
- `user_roles` table + `has_role()` security-definer (admin as non-self-service seeded role).
- Auth: email/password + Google, role-selection signup, both onboarding flows, `/verify-email`, `/forgot-password`, `/reset-password`.
- Route skeleton for every page in Section 7 with real empty states, skeleton loaders, and error/not-found boundaries.
- Landing page (`/`) built to spec.

**Phase 2 — Core loop: search → book → complete → review**
- `/search` with URL-state filters, list+map split, "Search this area", server-side radius query, "Open now" computed from availability rules.
- `/worker/[id]` public profile (the polished conversion page — tabs, sticky sidebar/mobile bar, sub-rating bars, portfolio, availability read-view).
- Booking creation flow, booking state machine enforced via a Postgres function that validates transitions + writes `booking_status_history` + fires notifications atomically.
- Client + worker booking dashboards, live status timeline, cancel/reschedule with policy.
- Reviews (one-per-completed-booking enforced in RLS + unique constraint), worker replies.

**Phase 3 — Messaging, payments, availability, calendar**
- Realtime conversations, typing/read via presence, Storage-backed attachments with signed URLs.
- Managed Stripe Payments: authorize on booking, capture on completion, auto-confirm window, refund path via admin.
- Wallet + coupons + invoices (PDF generation via edge function).
- Availability editor (recurring rules + exceptions), FullCalendar views for both roles.
- Notifications table + in-app center + Resend transactional emails, per the event→notification map.

**Phase 4 — Worker verification, admin, analytics, extras**
- Worker document uploads (private bucket, signed URLs, admin-only + owner read).
- Admin panel under `/admin` behind role gate: verification queue, disputes, moderation, categories, coupons, platform analytics.
- Worker analytics (response/cancel/completion/repeat rates), earnings charts.
- Favorites, referrals, call-request stub with Twilio TODO.

**Phase 5 — Stripe Connect swap-in**
- BYOK Stripe, Connect Express onboarding per worker, payout flow, webhook wiring. Isolated to `payments`/`wallets` modules; no schema churn.

## What I need from you

1. **Approve the stack substitutions** (TanStack Start instead of Next.js; managed Stripe now, BYOK Stripe Connect in Phase 5; Mapbox via connector; Twilio stubbed).
2. **Confirm start with Phase 1** in the very next message. I'll enable Cloud, generate the full schema + RLS, ship the design system, auth, onboarding, and the route skeleton with landing page.
3. Any deviation from the spec you want up front (e.g., drop admin from MVP, drop wallet, English-only for now, etc.) — otherwise I build to the spec as written.

Reply "go" (with any deviations) and I'll start Phase 1.