# Life pro 2.0

Personal planner: Today dashboard, To-do, Calendar (day / week / month), year wheel, notes and profile.
Static site (`index.html`) + one serverless function (`api/garmin.js`), deployed on Vercel. Data in Firebase.

## Login and data
- The app opens with a login screen (email + password, or Google). Accounts live in Firebase Authentication.
- Each user's data is one private Firestore document: `lifepro2/{uid}`. New accounts start empty.
- Changes sync live between devices; the newest version wins. A copy is cached in the browser per user.

## Language
English and Spanish (Me → Language, or the ES/EN switch on the login screen). Quick add understands both,
e.g. `gym every mon wed 7am #Health` or `gym cada lun mié 7:00 #Salud`.

## Garmin
Me → Garmin → paste your personal API key (connect.garmin.com → Settings → Personal API token).
The key is saved in your private Firestore document and sent only to `/api/garmin`, which checks your
Firebase login and reads steps, sleep, resting HR, Body Battery and activities from Garmin's personal API.

## Firebase setup (project lifepro-609ed)
1. Authentication → Sign-in method → enable **Email/Password** (and **Google** if you want it).
2. Authentication → Users → Add user (or use "Create account" on the login screen).
3. Authentication → Settings → Authorized domains → add the Vercel domain.
4. Firestore → Rules → add the `lifepro2/{userId}` block from `firestore.rules`.

Every push to `main` redeploys automatically on Vercel.
