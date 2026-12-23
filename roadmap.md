# Google Search Console setup
- [x] Prepare root verification tag and public sitemap.
- [x] Validate preview and request publishing approval.
- [x] Verify ownership, add the property, and submit the live sitemap.

# Onboarding and distinct dashboards
- [x] Collect client WhatsApp numbers on service requests and verify provider click-to-chat.
- [x] Fix provider registration and preserve account-role intent for email/Google signup.
- [x] Show client/provider account types safely in the database.
- [x] Replace overview placeholders and verify requests, calendar, completion and reviews with demo accounts.
- [x] Test account routing, switching, sign-out and mobile navigation.
- [x] Add back-to-home navigation on sign-in, password, dashboard and admin pages.
- [x] Simplify requests (suggest any time, remembered WhatsApp number) and one-tap accept + WhatsApp greeting.
- [x] Remove payment and earnings screens, navigation, tutorial steps and public claims for launch.
- [ ] Verify new-user confirmation delivery and a real Google signup — requires hosted auth settings access and an interactive Google account.
- [ ] Publish these changes to the live domain — requires explicit publishing approval.
- [ ] Phone sign-up texts: connect Twilio to sign-in phone settings (waiting on user Twilio account)

- [x] Test new email sign-up and existing unverified account reach dashboard without a code

- [x] Tutorial mode: guided pointer, captions, read-aloud, 5 languages (en, ar, hi, ur, tl)
- [x] Tutorial: one continuous cross-page walkthrough, with provider setup of services, price, areas and hours

# Code review follow-up (2026-12-19)
- [x] Lock verification, rating and listing fields; providers cannot approve own documents or edit review content
- [x] Hide home-base areas, retire unused private provider fields, remove signed-out admin check
- [x] Document uploads limited to photos/PDF up to 10 MB (storage and form)
- [x] Request a call links to a conversation and notifies the provider in one step
- [x] Search filters and distance run in the database with "Show more" paging

# Marketplace polish brief (2026-12-22)
- [x] Data: provider type, guest requests, client ratings
- [x] Design refresh: warm neutral surfaces, 1px borders, fewer shadows, 44px tap targets
- [x] Mobile: bottom bar, bottom sheets for filters and booking, scrolling category pills
- [x] Wording: "Services" / "Service providers" instead of "Professionals" / "Pros"
- [x] Encouraging empty states instead of raw zeros
- [x] Guest booking in three steps with a private status link and optional account save
- [x] AI search assistant that suggests services and pre-fills filters
- [x] Company vs independent freelancer: sign-up, profile, badges, filter
- [x] Providers rate clients; client rating shown on incoming requests
- [x] Bookings wait for provider approval by default; providers can switch approval off for instant confirmation, and the booking screen shows which applies
- [x] Look over the new screens in a real browser on phone and desktop (walkthrough passed 2026-12-22; 500 test providers declined by the user)
- [x] Tutorial in Bengali
- [x] Microphone on the assistant box: speak in any language, written down with Gemini 3.5 Transcribe

# Native phone app
- [x] Phone app beside the website: browse services, search providers, provider page with hiring prices and reviews
- [x] Phone sign-in and sign-up with the website's accounts, account screen with sign-out and account deletion, privacy screen
- [x] Phone booking requests (guest and signed-in), Bookings tab with cancel, guest bookings move to the account on sign-in, bottom tabs
- [x] Phone app: "What do you need help with today?" assistant with microphone, guided tutorial with read-aloud in six languages, design polish (logo in header, provider facts and price bar, grouped Account rows)
- [x] Phone app icon from the BlueLink logo
- [ ] Check the phone app on a real iPhone and Android phone (only Quick view was tested); the microphone and read-aloud need a rebuilt app there
- [ ] Before the stores: public privacy policy page and account-deletion page on the website, Google sign-in and password reset are website-only for now

# Phone app: service provider menu (everything providers can do on the website)
- [x] Provider menu in Account: booking requests (accept, decline, WhatsApp)
- [x] Jobs with progress steps
- [x] Profile: description, hourly price, years of experience, approval switch
- [x] Working hours and days off
- [x] Services offered and areas covered
- [x] Rating the client after a job; company or independent, daily price, WhatsApp number
- [x] Reviews with replies, calendar, messages, verification documents, referrals
- [x] Sign up as a service provider from the phone app
- [x] Design change away from the "Bootstrap" look (brief point 3): new fonts, colours and layouts on every website page (`redesign` branch)
- [x] Demo mode on preview addresses: 150 provider and 150 client accounts, kept out of the real database
- [x] New look in the phone app (`expo/`): the website's fonts, colours and filled shapes

# Phone app catch-up
- [x] Service providers rate clients from the phone app's Jobs screen
- [x] Phone app has the website's provider features: services and areas, reviews with replies, calendar, messages, verification documents, referrals, provider sign-up, company email code
- [x] Phone app has the website's client features: messages, saved providers, ask for a call, reviews after a finished booking, notifications, referrals, own details
- [ ] Still website-only: admin console, map view of providers, Google sign-in, password reset, provider photo gallery and custom skills, reporting a problem with a booking, changing the tutorial's phone tour to cover the new screens
- [ ] Verification documents from an installed phone need a rebuilt app (new file picker); only Quick view was tested
