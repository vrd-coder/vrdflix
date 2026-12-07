# Release and sports push notifications

The Settings page lets a signed-in user opt this browser/device into release-day alerts and sports alerts. Release alerts run after 9:00 AM India time for TMDB movie and TV releases whose original language is English or Hindi (movies use India cinema release dates). Scheduled sports streams from PPV.ST are checked every minute and sent when they are 10–11 minutes from starting. A PWA install and browser notification permission are both needed for phone notifications; installing alone does not grant permission.

## Required deployment setup

1. In Firebase Console, open **Project settings → Cloud Messaging → Web Push certificates** and generate a key pair. The public key is already added to this checkout's local `.env`; add that same value as `VITE_FIREBASE_VAPID_KEY` in Vercel's build environment, then rebuild/redeploy. The private VAPID key stays in Firebase.
2. In Firebase Console → **Firestore → Rules**, publish the matching `firestore.rules` file so signed-in users can register their own devices.
3. Create a Firebase service account with Firestore read/write access and permission to send Firebase Cloud Messaging messages. Keep its JSON private. Add its full JSON as the Vercel environment variable `FIREBASE_SERVICE_ACCOUNT_JSON`; do not commit it or paste it into chat.
4. Add `CRON_SECRET` as a long random Vercel environment variable. Vercel sends it to the cron endpoint in the Authorization header. Add `APP_BASE_URL` as the public site origin and set the TMDB credential as the server-only `TMDB_API_KEY` variable (do not use the public `VITE_` prefix on Vercel).
5. Configure a scheduler to call `GET /api/notifications-cron` every minute with `Authorization: Bearer <CRON_SECRET>`. Vercel minute-level cron jobs require a plan that supports them; Hobby's daily schedule cannot provide reliable 10-minute sports reminders. The minute schedule is intentionally not forced into `vercel.json`, so a Hobby deployment stays deployable. The endpoint also needs enough function runtime for the number of registered devices and releases.
6. Open the deployed site over HTTPS, sign in, visit **Settings**, enable notifications, and accept the browser permission prompt. On phones, install/open the PWA in a browser that supports Web Push.

## Data and behavior

Each opted-in device stores its FCM token and two alert preferences under that user's `notificationDevices` Firestore subcollection. The server reads those records using the service account. `notificationJobs` stores delivery de-duplication keys. Disable notifications in Settings to remove that device registration. Users can disable either release or sports alerts separately.

The current TMDB lookup is based on English/Hindi original language and India theatrical release dates; TMDB's catalog can be incomplete or late. TV alerts are for a show's first air date. PPV.ST streams without a scheduled `starts_at` value cannot receive a 10-minute reminder.
