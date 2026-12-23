<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- App emails use the managed email template registry and server-only sender, with sends attached to specific feature events; this preserves managed delivery without local queues or generic send endpoints.
- Keep `/lovable/*` request routes outside application redirects and guard them in their own handlers so managed email previews remain accessible only to authorised callers.
- Vite loads server environment values only into `process.env` and aliases entities to the hoisted compatible package so email rendering works without exposing credentials to browser code.
- Sitemap URLs derive from required route-level `staticData.sitemap` decisions via `src/lib/sitemap.ts`; exclude authenticated subtrees and account/booking/preview flows so private destinations never enter public discovery. Dynamic provider listings remain excluded until their public listing quality is ready.
- Account routing derives from protected user_roles.is_primary, never profile metadata; self-service selection accepts only client/worker and preserves separately assigned admin privileges.
- account_directory is a security-invoker view of protected roles for readable account-type inspection without duplicating authorization on profiles.
- Provider and client requests use booking_requests as the canonical booking intake; acceptance creates linked bookings and calendar entries atomically.

- Public and participant display-name queries use display_profiles, which exposes only names and avatars; private self/admin queries continue using profiles.
- Booking and request notifications are database-triggered so ordinary users never need arbitrary notification-write access.
- Client WhatsApp contacts are request-scoped snapshots protected by participant RLS, and click-to-chat URLs use the shared international-number validator; this avoids public contact exposure and guessed destinations.
- Tutorial captions live in `src/lib/tutorial-content.ts` and target elements by `data-tour`, with each step naming the page it lives on so one tour runs across pages; the read-aloud route accepts only those caption ids and saves each generated clip in the private `tutorial-audio` bucket, so visitors cannot request arbitrary speech and each clip is paid for once; run `bun scripts/warm-tutorial-audio.ts` after caption changes so no listener waits for a clip to be generated.
- Trusted provider fields (verification, ratings, listing, document review status, review content) are protected by database guard triggers that restrict direct API callers to an allow-list; trusted changes go through admins or SECURITY DEFINER functions, so the UI is never the security boundary.
- Multi-step user actions that must notify someone (such as call requests) run as one database function, and provider search filters, sorts and paginates in the `search_providers` function; this keeps success honest and results complete beyond one page.
- Guest bookings enter only through `create_guest_request`; their private links live in `guest_request_tokens` (no policies) and `claim_guest_requests` attaches them to an account, so requests and bookings may have no client and signed-out callers never touch the tables directly.
- Whether a new request is confirmed at once is decided by the `zz_request_auto_confirm` database trigger from the provider's approval setting and published hours in UAE time; screens only report the outcome, so it cannot be bypassed.
- Client ratings in `client_reviews` are readable only by their author and admins; everyone else gets averages through `client_trust`, which limits providers to clients who contacted them.
- The search assistant's server function answers only with service and area slugs checked against BlueLink's own lists, and all search filters live in `/search` URL parameters; model output never reaches a query unchecked. Every search box only sends its words as `ask`; the `/search` page asks the assistant and writes its answer into those parameters, and the home page box takes typed or spoken words only, with the microphone logic shared from `src/components/voice-request.tsx`.
- The phone app lives in `expo/` with its own screens and reads or writes BlueLink data only through operations declared under `src/routes/api/public/` (shared output shapes in `src/lib/api-schemas/`); this keeps the website untouched and installed app versions working when tables change.
- The phone app's tutorial captions come from the `phone` tour in `src/lib/tutorial-content.ts` through the tutorial operations, and its spoken requests go to the assistant operations as small compressed recordings; wording can change without a new app version and open AI calls stay limited per caller.
- The phone app's service provider operations live under `src/routes/api/public/work.*` and act as the signed-in provider; job steps and working-hours rules are in `src/lib/provider-work.ts`, so the phone never decides a job's next state itself.
- Registered-company status is granted only by the business email code functions in `src/lib/company-email.*`, with the address rules in `src/lib/business-email.ts` and a database guard refusing company status without a confirmed email; codes live in a table with no policies, so no screen can grant or read them.
- Look and feel lives in the tokens at the top of `src/styles.css`: Funnel Display and Funnel Sans, navy ink, and filled sky/mango/mint/rose shapes with large corners taken from the logo's links. Use fills and space rather than outlined boxes, small uppercase labels or gradients, and provider listings go through `src/components/provider-card.tsx`; this keeps every page recognisably BlueLink.
- Demo people live only in the browser under `src/demo/`, on the preview addresses allowed by `src/demo/enabled.ts`; never add invented people to the shared database, because the preview and bluelink.life read the same one. A change to a table, policy, trigger or database function used by the website needs the same change in `src/demo/backend.ts`.
- The phone app's look mirrors the website's tokens in `expo/global.css` and `expo/lib/theme.ts`, with fonts chosen per weight in `expo/lib/fonts.ts`; change a colour or face in both apps together so they stay one brand.
