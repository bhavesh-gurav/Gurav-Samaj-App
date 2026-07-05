# Gurav Samaj - React Native Mobile App

This project leverages a clean architecture approach using **React Native**, **TypeScript**, **Expo**, **Redux Toolkit**, and **React Navigation** to deliver a top-tier mobile application tailored for the Gurav Samaj community.

## 🚀 Environment Variable Config
1. Create a `.env` file at the root of the project.
2. Fill out Firebase keys:

```env
EXPO_PUBLIC_FIREBASE_API_KEY="your-api-key"
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN="gurav-samaj-app.firebaseapp.com"
EXPO_PUBLIC_FIREBASE_PROJECT_ID="gurav-samaj-app"
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET="gurav-samaj-app.appspot.com"
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID="your-sender-id"
EXPO_PUBLIC_FIREBASE_APP_ID="your-app-id"
```

---

## 🛠️ Build Instructions for Android & iOS

This project is built atop Expo (SDK 54), making builds entirely seamless through EAS (Expo Application Services).

### Development
To run locally:
```bash
npm install
npx expo start
```
Use the Expo Go app on iOS/Android, or press `a` to open Android Emulator, `i` for iOS Simulator.

### Running Unit Tests
To run the automated programmatic test suite verifying directory privacy, calendar filters, and moderation status controls:
```bash
node src/tests/unitTests.ts
```

---

## 🔥 Firebase Setup Guide & Security Rules

1. **Create Project**: Go to [Firebase Console](https://console.firebase.google.com/) and create a project named "Gurav Samaj App".
2. **Setup Authentication**:
   - Enable **Phone** (OTP) sign-in method in Auth Settings.
   - For testing in development, register a testing phone number (e.g., `+91 98765 43210` with verification code `123456`).
3. **Firestore Security Rules**:
   - Go to Firestore Database > Rules and publish the contents of [firestore.rules](file:///d:/Gurav%20Samaj%20Calender/firestore.rules).
4. **Setup Apps**: Add Android and iOS apps in project settings and configure environment credentials accordingly.

---

## 📊 Required Firestore Composite Indexes

To prevent query failures, compile these composite indexes in the Firebase Console:

1. **Collection**: `users`
   - Fields: `birthMonth` (Ascending), `birthDay` (Ascending), `approvalStatus` (Ascending)
   - Scope: Collection
   
2. **Collection**: `events`
   - Fields: `eventDate` (Ascending), `approvalStatus` (Ascending)
   - Scope: Collection

3. **Collection**: `events`
   - Fields: `createdByUserId` (Ascending), `createdAt` (Descending)
   - Scope: Collection

4. **Collection**: `announcements`
   - Fields: `approvalStatus` (Ascending), `isPinned` (Descending), `publishedAt` (Descending)
   - Scope: Collection

---

## 🔑 Admin Role Setup

Firestore security rules check user claims for administrative permissions:
`request.auth.token.admin == true`

To grant admin status to a user:
1. Initialize Firebase Admin SDK in a Node/Python script.
2. Call `setCustomUserClaims`:
   ```javascript
   admin.auth().setCustomUserClaims(uid, { admin: true });
   ```
3. The user must sign out and sign back in for the new claims to be embedded into their Auth token.

---

## 📱 Phase 1 Features & Screen Layouts

The application implements exactly five bottom tabs:

1. **Home Tab**
   - High-value dashboard.
   - Greetings dynamically tailored by locale (Marathi / English) and authentication status.
   - Real-time location-based Panchang details (Sunrise, Sunset, Rahu Kaal, Abhijit Muhurat).
   - Nearest upcoming festival banner with countdown.
   - latest pinned announcements.
   - Upcoming events feed.
   - Today's Samaj birthdays list.
   - Quick action shortcuts.

2. **Calendar Tab**
   - Monthly grid with clean Auspicious indicators (Ekadashi, Purnima, Amavasya, Holidays).
   - Scrollable filter strip (All, Festivals, Ekadashi, Purnima, Amavasya, Events, Holidays) that dims non-matching grid days.
   - Nested Stack: Calendar → [DayDetail](file:///d:/Gurav%20Samaj%20Calender/src/presentation/screens/DayDetailScreen.tsx) → [FestivalDetail](file:///d:/Gurav%20Samaj%20Calender/src/presentation/screens/FestivalDetailScreen.tsx).
   - Saves daily reminders utilizing the local notification interface.

3. **Community Tab**
   - Categorized announcements feed.
   - Pinned posts positioned first.
   - Moderated upcoming events list.
   - Nested Stack: Community → [EventDetail](file:///d:/Gurav%20Samaj%20Calender/src/presentation/screens/EventDetailScreen.tsx) → [AddEvent](file:///d:/Gurav%20Samaj%20Calender/src/presentation/screens/AddEventScreen.tsx).
   - RSVP selectors (Going, Interested, Cannot Attend).
   - Private event submission flow (marked `pending` for moderation).

4. **Directory Tab**
   - Privacy-first member search directory.
   - Filter listings by city, profession, or blood donor group.
   - Nested Stack: Directory → [MemberDetail](file:///d:/Gurav%20Samaj%20Calender/src/presentation/screens/MemberDetailScreen.tsx).
   - Restricts details view from guest users, presenting an informational overlay.
   - Contacts hidden by default: Users submit a "Request Contact" record, and details become visible only when approved by the recipient.

5. **Profile Tab**
   - Personal details modifications.
   - Activity trackers (RSVPs feed, sent/received requests list, submitted events, local reminders).
   - User identity privacy toggles.
   - Theme configuration (Light, Dark, System default) and Language toggling (English / Marathi).
   - Account deletion request triggers.
   - Developer seed button to populate mock data for testing.

---

## ⚠️ Phase 1 Limitations
- Matrimonial profiles, public open chats, and payment processing are excluded.
- Event cover image attachments use image URL inputs instead of physical device image pickers.
- Local reminders run on standard local alert timers; FCM messaging requires setting up custom native build profiles (APNs and credentials).
