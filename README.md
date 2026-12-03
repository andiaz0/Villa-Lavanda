# Villa Lavanda

Villa Lavanda is a multilingual villa website with server-side booking requests, contact messages, Airbnb iCal display, and branded transaction emails.

## Languages

The public website supports Albanian (default), Macedonian, and English. The language selector stores the visitor's choice and loads its catalog from `locales/sq.json`, `locales/mk.json`, or `locales/en.json`. Inline translations remain only as a fallback for opening the site directly from disk.

## Booking and contact notifications....

`/api/booking?action=request` stores a booking request in Supabase and sends these notifications through Resend when mail settings are configured:

- Administrator: new booking request, new contact message, cancellation update.
- Guest: request received, confirmation, rejection, cancellation, payment instructions, and check-in reminder.

The branded templates are localized by the guest's selected language. Email delivery errors do not erase a saved booking request.

## Production setupwddw

1. Create a Supabase project and run `database/schema.sql` in its SQL editor.
2. Add the variables from `.env.example` in Vercel Project Settings → Environment Variables.
3. Create and verify the sender domain in Resend, then set `EMAIL_FROM` and `RESEND_API_KEY`.
4. Set `ADMIN_NOTIFICATION_EMAIL` to the inbox that should receive booking and contact alerts.
5. Set `AIRBNB_ICS_URL` to the private Airbnb export link. It is fetched server-side and must never be added to `script.js`.
6. To show verified Google reviews, enable Places API (New), then set `GOOGLE_PLACES_API_KEY` and `GOOGLE_PLACE_ID`. The key is used only by the server-side `/api/reviews` route.

Vercel runs the protected check-in reminder route daily at 08:00 UTC. Vercel Cron uses `CRON_SECRET` as the bearer authorization value in production.

## Server routes

- `POST /api/booking?action=request`: creates a booking request.
- `POST /api/booking?action=contact`: stores and notifies about a contact message.
- `PATCH /api/booking?action=status`: admin-only booking status update.
- `POST /api/booking?action=payment-instructions`: admin-only guest payment email.
- `GET|POST /api/cron?action=checkin-reminders`: protected reminder job.
- `GET /api/airbnb-calendar`: server-side Airbnb iCal proxy.
- `GET /api/reviews?source=google`: server-side Google Places review feed.

## Checks

```bash
npm test
npm run check
```
