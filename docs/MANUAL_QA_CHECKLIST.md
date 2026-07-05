# Manual QA Test Checklist: Gurav Samaj App

This checklist outlines the manual QA validation scenarios required to certify the application as stable and production-ready.

---

## 📱 Installation & General Settings

### 1. Fresh Install
- **Steps**:
  1. Uninstall any previous instances of the application.
  2. Install the build on a clean emulator/physical device.
  3. Start the application.
- **Expected Results**:
  - The app launches directly into the **Login Screen**.
  - Default language loads correctly based on device region (English/Marathi).
  - No red-screen layout warnings or initialization crashes occur.

### 2. Dark Mode & Marathi Language Toggles
- **Steps**:
  1. Toggle system theme to Dark Mode in device settings.
  2. Go to **Profile > Settings > App Settings** and switch theme between Light/Dark/System.
  3. Go to **Language settings** and switch from English to Marathi, then back.
- **Expected Results**:
  - All text content and background styles immediately adapt to high-contrast colors.
  - Translates all headers, labels, placeholders, and buttons instantly.

---

## 🔑 Authentication Flows

### 3. Guest Mode
- **Steps**:
  1. From the Login screen, tap **Skip / अतिथी म्हणून पुढे जा**.
  2. Attempt to open the **Directory** tab.
  3. Attempt to tap the **Add Event** button in the **Community** tab.
- **Expected Results**:
  - Home and Calendar load public announcements/schedules.
  - Directory and Add Event pages render a warning overlay block.
  - No crashes or permission errors are thrown.

### 4. OTP Login & Onboarding Registration
- **Steps**:
  1. Enter mobile number `9876543210`. Verify validation checks block invalid numbers.
  2. Enter dev test OTP code `123456`.
  3. For a new account: check that it navigates to the **Complete Profile** onboarding screen.
  4. Complete profile (Full Name, DOB, City, Profession) and save.
- **Expected Results**:
  - User profile is saved to Firestore under `memberProfiles` with `status: "pending"`.
  - App redirects to Home dashboard, displaying user's name in the greeting card.

---

## 📅 Calendar & Auspicious Grid Filters

### 5. Calendar Filters & Day Detail View
- **Steps**:
  1. Navigate to the **Calendar** tab.
  2. Tap filters in the scrollable top bar: All, Festivals, Ekadashi, Purnima, Amavasya, Events, Holidays.
  3. Tap a date cell to open the **Day Detail** view.
  4. Tap the **Set Daily Auspicious Reminder** button.
- **Expected Results**:
  - Date cells that do not match the active filter are dimmed (opacity 0.25).
  - Day Detail renders Sunrise, Sunset, Rahu Kaal, and local Samaj events cleanly.
  - Scheduling reminders generates a confirmation notification banner.

---

## 👥 Member Directory & Contact Exchange

### 6. Search, Filters, and Privacy Settings
- **Steps**:
  1. Go to the **Directory** tab as a logged-in user.
  2. Search by name or toggle quick chips (Blood Donor, City, Profession).
  3. Open **Member Detail Screen** for a member with private contact settings.
  4. Tap **Request Contact**.
  5. Sign out, log in as the receiving member, go to **Profile > Activity > Received Requests**, and tap **Accept**.
  6. Return to original account, check detail screen.
- **Expected Results**:
  - List displays only approved, directory-visible profiles.
  - Private numbers are masked. Tapping **Request Contact** submits request and renders a pending tag.
  - Accepting request reveals phone/WhatsApp buttons on the caller's view.

---

## 📤 Event Submission & Moderation

### 7. Event Submission & Admin Approval
- **Steps**:
  1. Go to **Community > Add Event**.
  2. Attempt submission with empty values. Verify validation warnings block it.
  3. Fill out values (Title, Venue, Date, Time, Contact Phone) and submit.
  4. Check **Profile > Activity > Submitted Events**.
- **Expected Results**:
  - The submit button shows a loading spinner and is disabled during write.
  - Successful submissions show a success popup.
  - The event appears in the user's activity feed as `PENDING`, but is hidden from the public calendar/events lists until approved by admin.

---

## 🔌 Offline & Boundary Safety

### 8. Offline Performance (No Network)
- **Steps**:
  1. Toggle **Airplane Mode** on the device.
  2. Navigate through Directory, Calendar, and Profile tabs.
  3. Attempt an event submission.
- **Expected Results**:
  - Cached calendar data calculations render without crashing.
  - UI shows a standard offline error message or skeleton.
  - Offline submissions fail gracefully with a retry prompt.
