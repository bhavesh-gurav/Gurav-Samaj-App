# Comprehensive Technical Project Analysis: Gurav Samaj App

This document provides a complete technical analysis of the **Gurav Samaj Mobile App** codebase. The application is built using **React Native (Expo SDK 54)**, **TypeScript**, **Redux Toolkit**, and **Firebase (Auth & Firestore)**.

---

## 1. Directory Structure & Architecture

The project adheres to a clean architecture pattern, enforcing a strict separation of concerns between core logic, domain definitions, data access, and presentation layers.

```
d:/Gurav Samaj Calender/
├── App.tsx                        # App entry point bootstrapping Redux, Theme, and i18n
├── app.json                       # Expo configuration (SDK 54)
├── package.json                   # Project scripts and dependencies
├── tsconfig.json                  # TypeScript compiler settings
└── src/
    ├── core/                      # Constants, translations, styling, and mathematical utilities
    │   ├── constants/             # Global configurations (e.g., national holidays list)
    │   ├── i18n/                  # Localisation setup for Marathi and English
    │   ├── theme/                 # Saffron-based styling tokens and Context Providers
    │   └── utils/                 # Panchang computations and calendar grids generators
    ├── data/                      # External client setups and repository implementations
    │   └── firebase/              # Firebase client, Firestore services, and Mobile Auth mock logic
    ├── domain/                    # Abstract definitions and TypeScript interfaces
    │   └── models/                # Core domain schemas (CalendarCellData, PanchangDay)
    └── presentation/              # UI components, navigators, and state management
        ├── components/            # Reusable components (e.g., DayCell, BirthdayModal)
        ├── navigation/            # Root Navigator and Bottom Tab navigations
        ├── screens/               # Main screens (Calendar, Community, Profile, DayDetail, etc.)
        └── store/                 # Redux Toolkit store config and global app state slices
```

---

## 2. Core Functional Feature Analysis

### 2.1 Astronomical Panchang & Calculations
The core value proposition of the app is its built-in astronomical calculations, calculating exact coordinates for Hindu calendar metrics based on the observer's geographic location.
- **Astronomy Calculations**: Implemented in [panchang.ts](file:///d:/Gurav%20Samaj%20Calender/src/core/utils/panchang.ts) using the `astronomy-engine` package.
- **Geotargeting**: Fetches the device's location via `expo-location` on first load in [CalendarScreen.tsx](file:///d:/Gurav%20Samaj%20Calender/src/presentation/screens/CalendarScreen.tsx). It uses a fallback to Mumbai coordinates (`19.0760° N, 72.8777° E`) if the user denies permissions or an error occurs.
- **Calculated Attributes**:
  - **Sunrise / Sunset**: Real astronomical rise and set events.
  - **Tithi / Paksha**: Approximated based on lunar month cycles (`29.53059` days) using a reference new moon date (January 29, 2025).
  - **Nakshatra / Yoga / Karana**: Calculated using mathematical offsets and cycles mapping standard lunar segments.
  - **Rahu Kaal / Abhijit Muhurat**: Calculated based on the precise sunrise and sunset times split into 8 daylight segments, varying per weekday.
- **Grid Generator**: [calendarGenerator.ts](file:///d:/Gurav%20Samaj%20Calender/src/core/utils/calendarGenerator.ts) compiles individual daily cell info into a grid (weeks × 7 days) and appends Indian national holidays from [nationalHolidays.ts](file:///d:/Gurav%20Samaj%20Calender/src/core/constants/nationalHolidays.ts).

### 2.2 User Authentication System
The application implements a unique authentication flow optimized for simplicity:
- **Mobile Number Authentication**: In [authService.ts](file:///d:/Gurav%20Samaj%20Calender/src/data/firebase/authService.ts), the app translates a user's 10-digit mobile number into a deterministic email and password combo (`${mobile}@guravsamaj.app` / `${mobile}_gurav_secure`).
- **Seamless Registration**: It first calls `signInWithEmailAndPassword`. If the user does not exist (triggering `auth/user-not-found` or `auth/invalid-credential`), it automatically registers them via `createUserWithEmailAndPassword`.
- **Guest Access**: Users can skip login entirely, storing `isGuest: true` in the Redux store to browse the calendar without community features.

### 2.3 Community Module & Firestore Integration
Community interaction is managed via Firebase Firestore, defined in [firestoreService.ts](file:///d:/Gurav%20Samaj%20Calender/src/data/firebase/firestoreService.ts):
- **User Profiles**: Profiles are saved into the `users` collection containing name, mobile number, and birthday. 
- **Today's Birthdays**: Queried dynamically by comparing `birthMonth` and `birthDay` fields.
- **Community Events**: Users can submit community events (title, location, address, city, time, date) via [AddEventScreen.tsx](file:///d:/Gurav%20Samaj%20Calender/src/presentation/screens/AddEventScreen.tsx), which are saved in the `events` collection.
- **Permissions**: Routing constraints in [RootNavigator.tsx](file:///d:/Gurav%20Samaj%20Calender/src/presentation/navigation/RootNavigator.tsx) display a limited `GuestTabs` navigation layout for guests (omitting the community feed) and hide event creation pages.

### 2.4 Theming System
The visual styling has a distinct spiritual aesthetic tailored for the community:
- **Color System**: Outlined in [colors.ts](file:///d:/Gurav%20Samaj%20Calender/src/core/theme/colors.ts). It uses a deep Saffron/Orange primary tone (`#E65100` for light mode, `#FF9800` for dark mode) with gold accents.
- **Provider**: The [ThemeProvider.tsx](file:///d:/Gurav%20Samaj%20Calender/src/core/theme/ThemeProvider.tsx) integrates system theme changes dynamically via React Native's `useColorScheme()` combined with persistent user preferences from Redux.

### 2.5 Localisation (i18n)
- Configured in [i18n.ts](file:///d:/Gurav%20Samaj%20Calender/src/core/i18n/i18n.ts).
- Translation files are stored in `en.json` (English) and `mr.json` (Marathi).
- Uses `expo-localization` to automatically sync device language settings on initial launch if a preference is not stored in Redux.
- Translates core Hindu Panchang terminology (Tithi names, month names, and Nakshatras) using translation maps in [panchangTranslations.ts](file:///d:/Gurav%20Samaj%20Calender/src/core/utils/panchangTranslations.ts).

---

## 3. Technology Stack & Key Dependencies

Detailed view of the versions and packages used:

| Package Group | Dependency Name | Version | Description / Purpose |
| :--- | :--- | :--- | :--- |
| **Core Framework** | `expo` | `~54.0.33` | Application runtime environment (SDK 52/54) |
| | `react` | `19.1.0` | React core library |
| | `react-native` | `0.81.5` | Native mobile bridging layer |
| **State Management** | `@reduxjs/toolkit` | `^2.11.2` | Scalable Redux structure |
| | `react-redux` | `^9.2.0` | Redux bindings for React |
| | `redux-persist` | `^6.0.0` | Persistent state synchronization |
| | `@react-native-async-storage/async-storage` | `^2.2.0` | Caching storage backing for redux-persist |
| **Navigation** | `@react-navigation/native` | `^7.1.28` | Standard navigation container |
| | `@react-navigation/native-stack` | `^7.13.0` | Native view stacks |
| | `@react-navigation/bottom-tabs` | `^7.14.0` | Bottom tab layouts |
| **Database & API** | `firebase` | `^12.9.0` | Client SDK for Auth & Firestore |
| | `astronomy-engine` | `^2.1.19` | Astronomical calculations library |
| **UX & Extras** | `i18next` / `react-i18next` | `^25.8.13` / `^16.5.4` | Localisation frameworks |
| | `expo-location` | `^19.0.8` | GPS geolocation fetching |
| | `react-native-reanimated` | `^4.2.2` | High-performance visual transitions |

---

## 4. Key Workflows & Code Patterns

### 4.1 State Management (Redux Store)
The Redux slice in [appSlice.ts](file:///d:/Gurav%20Samaj%20Calender/src/presentation/store/slices/appSlice.ts) persists core variables so that the app starts up with pre-cached configurations:
```typescript
interface AppState {
    theme: ThemeType;
    isFirstLaunch: boolean;
    language: 'en' | 'mr' | null;
    calendarData: Record<string, (CalendarCellData | null)[][]>;
    userName: string | null;
    userBirthDate: string | null;
    lastBirthdayShownDate: string | null;
    isGuest: boolean;
}
```
Only the `app` slice is persistent under `redux-persist` configurations in [store/index.ts](file:///d:/Gurav%20Samaj%20Calender/src/presentation/store/index.ts).

### 4.2 Dynamic Calendar Cell Customisation
Inside [DayCell.tsx](file:///d:/Gurav%20Samaj%20Calender/src/presentation/components/DayCell.tsx), custom logic colors calendar cells and highlights auspicious dates:
- **Colors**: Today's cell gets a saffron border (`#FF6F00`), Sundays/Holidays have light red background overlays (`#ffebee`/`#ffcdd2`), and default days are standard surface colors.
- **Indicator Flags**: Special days are highlighted in text color:
  - **Ekadashi**: Colored in green (`#4caf50`).
  - **Purnima**: Colored in amber (`#ffb300`).
  - **Amavasya**: Colored in red (`#d32f2f`).
- **Events**: Small visual dots (blue) indicate community events, and birthday cakes icons (🎉) highlight user birthdays.

---

## 5. Security & Firestore Rules

The database security is configured for standard multitenant data privacy. The security constraints defined in Firestore are:
- **Users**: Read access is allowed to any logged-in user. Write operations are restricted exclusively to the profile owner (`request.auth.uid == userId`).
- **Events**: Read access is allowed to all logged-in users. Add actions are allowed to any authenticated user. Modify/Delete operations are limited to the creator (`resource.data.createdByUserId == request.auth.uid`).

---

## 6. Recommendations & Roadmap Improvements

1. **Verify Astronomical Computations over Time**:
   - *Observation*: The current lunar calculations inside [panchang.ts](file:///d:/Gurav%20Samaj%20Calender/src/core/utils/panchang.ts) use a linear division of the lunar cycle (`29.53059` days) relative to January 29, 2025.
   - *Risk*: Tithi and Nakshatra durations are not uniform and fluctuate due to orbital variations. Over several years, the current approximation model will drift from actual regional calendar panchang data.
   - *Solution*: Incorporate exact celestial longitude computations (the angular difference between Sun and Moon positions) using the `astronomy-engine` for true Tithis, or query a validated planetary API.

2. **Transition to SMS OTP Verification**:
   - *Observation*: The current authentication system maps a user's mobile number deterministically to a static email and password in [authService.ts](file:///d:/Gurav%20Samaj%20Calender/src/data/firebase/authService.ts).
   - *Risk*: Anyone can sign in as any user by simply inputting their mobile number, as there is no proof of ownership.
   - *Solution*: Set up Firebase Phone Auth or integrate a secondary SMS gateway (such as Twilio) to verify the login with a one-time OTP.

3. **Database Index Verification**:
   - *Requirement*: Querying upcoming events ordered by date requires a composite index on Firestore: `events` -> `eventDate` (ASC) and `createdAt` if filtered together. Ensure that these indexes are deployed in the Firebase Console to prevent runtime query failures.
