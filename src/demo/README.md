# Demo data (test version only)

150 invented service providers and 150 invented clients, used to try BlueLink with a full marketplace.

- **Never on the live site.** `enabled.ts` turns the demo on only for `localhost` and Lovable *preview* addresses. On bluelink.life, and on any other address, this folder is never loaded.
- **Never in the real database.** While the demo is on, requests for the BlueLink database are answered in the browser by `backend.ts`, using rows built by `seed.ts`. Nothing is sent to or saved in the real database.
- **Changes stay on the device.** Bookings, messages and edits are kept in that browser until "Start fresh" is pressed in the demo panel.
- **People are not real.** Names are invented, phone numbers are placeholders, and the portraits are AI-generated images from faker-js/assets-person-portrait (CC0).

Every account signs in on the normal sign-in page with its email and the password shown in the demo panel.

`backend.ts` copies the database rules in `drizzle/migrations`. When a rule there changes, change it here too.
