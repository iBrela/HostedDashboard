# Handyman Admin Dashboard

React interface for staff: jobs and AI-suggested assignments, the handyman list, people
and their verification, support requests, staff accounts and reports. All data comes from the
HandymanBackend API.

## Run

Start the backend first (see its README), then:

```bash
npm ci
npm start
```

Open `http://127.0.0.1:3000` and log in with an account made by the backend's
`create_owner` script. Owners and admins invite others under Admin Settings. The email
holds a link that works once, for 48 hours, to set a password.

If the backend isn't on `http://localhost:8000`, copy `.env.example` to `.env.local` and
change `REACT_APP_API_URL`. The backend must list the dashboard's address in
`CORS_ORIGINS`, and as `DASHBOARD_URL` for the links in invitations. The address is fixed at build time, so set it before `npm run build`.

## Handyman list

Only people on this list can join the app as a handyman. Admins and owners add them with **Upload CSV** or **Add
handyman**; the upload window has a template. Every line is checked before anything is saved. After someone joins in the
app, approve them with **Review**.

## Test

```bash
npm test -- --watchAll=false
npm run build
```

The Firebase rules in this folder are still used by the Android app. They are tested against local emulators. This needs the Firebase CLI
and Java 21 or newer:

```bash
cd rules-tests && npm install && npm test
```

Don't deploy the rules before existing accounts are migrated. See "Moving
existing accounts to these rules" in the HandymanApp README.
