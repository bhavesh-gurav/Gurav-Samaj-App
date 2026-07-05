# Firebase Setup & Deployment Guide

This document describes how to configure your Firebase project and deploy Firestore rules/indexes to support the Gurav Samaj application.

---

## 1. Firebase Authentication Providers

### Phone Authentication (Required)
1. Go to the [Firebase Console](https://console.firebase.google.com/).
2. Select your project and navigate to **Build > Authentication > Sign-in method**.
3. Add the **Phone** provider and enable it.

### Development Bypass (Mocking)
During local development, you can register test phone numbers to avoid charges:
* Expand the **Phone** provider settings in Firebase Console.
* Click **Phone numbers for testing**.
* Add: `+919876543210` with verification code `123456`.
* In local development mode, entering `123456` will automatically authenticate the user.

---

## 2. Firestore Database Settings
* **Database Mode**: Enable **Production Mode** (which locks all reads/writes by default, allowing our security rules to take full control).
* **Location**: Select a regional location closest to your users (e.g., `asia-south1` for India).

---

## 3. Firestore Rules Deployment
We use a command-line interface or the Firebase Console to deploy rules.

### Option A: Firebase CLI (Recommended)
1. Install Firebase tools:
   ```bash
   npm install -g firebase-tools
   ```
2. Log in and select your project:
   ```bash
   firebase login
   firebase use --add
   ```
3. Deploy Firestore rules and indexes:
   ```bash
   firebase deploy --only firestore
   ```

### Option B: Firebase Web Console
1. Copy the contents of [firestore.rules](file:///d:/Gurav%20Samaj%20Calender/firestore.rules).
2. Go to **Firestore Database > Rules** tab, paste the code, and click **Publish**.
3. Go to **Firestore Database > Indexes** tab, and enter the composite index parameters defined in [firestore.indexes.json](file:///d:/Gurav%20Samaj%20Calender/firestore.indexes.json).

---

## 4. How to Assign Admin Roles
Firestore security rules restrict administrative actions (like approving events and posting announcements) to accounts containing the custom user claim `{ admin: true }`.

You can assign this claim using the Firebase Admin SDK in a Node.js script:

```javascript
const admin = require('firebase-admin');
admin.initializeApp();

async function makeAdmin(uid) {
  await admin.auth().setCustomUserClaims(uid, { admin: true });
  console.log(`Successfully promoted user ${uid} to Administrator.`);
}

makeAdmin("TARGET_USER_UID_HERE");
```

After running this script, the user must **sign out and sign back in** for the custom claims to hydrate into their client Auth token.

---

## 5. Storage Rules (Optional)
If cover image file uploads are enabled in the future, apply these security rules for Firebase Storage:

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /eventImages/{allPaths=**} {
      allow read: if true;
      allow write: if request.auth != null;
    }
    match /profileImages/{userId}/{allPaths=**} {
      allow read: if true;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

---

## 6. Testing Scenarios

### Scenario A: Guest Mode
1. Start the app. Click **Skip / अतिथी म्हणून पुढे जा** on the Login Screen.
2. Navigate to the **Directory** tab. You should see a clean warning overlay explaining that the directory requires login, rather than a crash.
3. Click the floating **Add Event** button in the **Community** tab. You should be blocked and see a Login redirect prompt.

### Scenario B: Event Submissions Moderation
1. Log in with the test phone number `9876543210` (Code `123456`).
2. Go to **Community > Add Event**. Fill out the form fields and press submit.
3. Once submitted, navigate to **Profile > Activity > Submitted Events**. The event should display with status `PENDING`. It will not show up in the public Community lists for other users until approved by an admin.
