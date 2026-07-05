# Bug Audit & Fixes: Gurav Samaj App

This document details the root causes and technical resolutions for the critical runtime failures discovered in the Phase 1 implementation.

---

## 1. Event Submission Failure

### Root Cause
* **Firestore Undefined Payload Fields**: Inside `AddEventScreen.tsx`, optional fields such as `coverImageUrl` were passed to `createEvent` as `undefined` when left blank (e.g., using `coverImageUrl.trim() || undefined`). The Firebase Web SDK rejects any javascript object containing `undefined` properties, throwing a `FirebaseError: Function addDoc() called with invalid data. Unsupported field value: undefined`.
* **Timestamps Divergence**: Event dates were stored as ISO strings (`YYYY-MM-DD`) in some places and compared with native JS Dates elsewhere, creating inconsistencies.
* **Security Rules Mismatch**: The security rules enforced that new events have `status == 'pending'` (and previously `approvalStatus == 'pending'`). If a guest user somehow bypassed the buttons and reached the submission page, the write was blocked at the database level, but the UI did not handle the permission exception gracefully.

### Affected Files
* [AddEventScreen.tsx](file:///d:/Gurav%20Samaj%20Calender/src/presentation/screens/AddEventScreen.tsx)
* [firestoreService.ts](file:///d:/Gurav%20Samaj%20Calender/src/data/firebase/firestoreService.ts)
* [firestore.rules](file:///d:/Gurav%20Samaj%20Calender/firestore.rules)

### Fix Applied
1. Standardised the event payload. Every optional string is converted to `null` instead of `undefined` before calling Firestore.
2. Form validation ensures required fields are set and strings are trimmed.
3. Enabled disabled button states during saving to prevent duplicate submissions.
4. Rewrote event repository queries to use Firestore `Timestamp` objects for creation/updates, and mapped server timestamps safely.

---

## 2. Directory Tab Failure

### Root Cause
* **TypeError in Client-side Filtering**: In `firestoreService.ts`, the directory search method filtered documents client-side using `item.serviceCategories.some(...)`. However, for members who did not register optional business/service categories, `serviceCategories` was saved as missing or `undefined`. Calling `.some()` on `undefined` threw a fatal type crash, crashing the entire list render.
* **Missing Index for Compound Query**: Compounding filters for visible and approved profiles required composite indexes in Firestore which were not fully documented or configured.
* **Missing Safe Fallbacks in UI**: `DirectoryScreen.tsx` and `MemberCard` did not check for missing values for `profileImageUrl`, `city`, `profession`, or `about`, causing layout breaks or null exceptions on rendering.

### Affected Files
* [DirectoryScreen.tsx](file:///d:/Gurav%20Samaj%20Calender/src/presentation/screens/DirectoryScreen.tsx)
* [MemberDetailScreen.tsx](file:///d:/Gurav%20Samaj%20Calender/src/presentation/screens/MemberDetailScreen.tsx)
* [firestoreService.ts](file:///d:/Gurav%20Samaj%20Calender/src/data/firebase/firestoreService.ts)

### Fix Applied
1. Standardised user profiles into the `memberProfiles` collection utilizing a strict `MemberProfile` interface.
2. Normalised all optional profile fields to `null` if missing, preventing type exceptions.
3. Added safe fallback strings (`item.serviceCategories || []`) in directory search filters and screen renders.
4. Implemented full guest warnings, preventing unauthenticated reads from querying the directory, and added retry states on query permission errors.
