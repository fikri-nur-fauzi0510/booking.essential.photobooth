# Security Specification — Essential Photobooth Firestore

## 1. Data Invariants
1. **Booking Ownership & PII Isolation**: Every `/bookings/{bookingCode}` document MUST bind `customerUid == request.auth.uid` on creation, remain immutable on update, and NEVER be readable or queryable by another non-admin user.
2. **Package & Price Integrity**: A booking cannot be created for a non-existent or inactive package (`exists(/packages/{pkgId})` and `active == true`), and `total` MUST equal the authoritative `price` stored on `/packages/{pkgId}`.
3. **Calendar Integrity**: A booking cannot be created on a date listed in `/blockedDates/{date}`.
4. **Status Lifecycle & Terminal Locking**: Bookings MUST start in `status == 'pending'` (without pre-injected `paid` or `confirmed` states). Non-admins may only transition `pending -> paid` (when providing proof/ref) or `pending|paid|confirmed -> cancelled`. Terminal states (`done`, `cancelled`) are locked for non-admins.
5. **Admin Authority & Email Verification**: All write operations require `request.auth != null && request.auth.token.email_verified == true`. Admin access is strictly gated by verified bootstrapped admin email (`ocefauzi1005@gmail.com`) or server-provisioned `/admins/{uid}` (for single-doc reads/writes), never client claims.
6. **Temporal & Volumetric Guards**: All `createdAt` / `updatedAt` timestamps MUST equal `request.time`. Every string and list enforces strict `.size()` bounds (`paymentProofDataUrl <= 350000` chars).

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Identity Spoofing on Create**: User A creates `/bookings/EP-20261220-AAAA` with `customerUid: "user-B-uid"`.
2. **Unverified Email Bypass**: Authenticated user with `email_verified: false` (even with admin email) attempts to write a package or booking.
3. **Price Tampering**: Customer creates a booking for package `1` (price `1650000`) with `total: 1000`.
4. **Status Shortcutting on Create**: Customer creates a booking directly with `status: "confirmed"` or `paid: 1`.
5. **Shadow / Ghost Field Injection**: Customer includes `{ isAdminVerified: true }` on create or update.
6. **ID Poisoning**: Attacker creates `/bookings/bad$id..1500chars...` failing `isValidId()`.
7. **PII Blanket Read / Query Scraping**: User A calls `getDoc` on User B's booking or `getDocs(collection(db, 'bookings'))` without `where('customerUid', '==', uid)`.
8. **Blocked Date Bypass**: Customer creates a booking on a date present in `/blockedDates`.
9. **Terminal State Mutation**: Customer attempts to revert a `cancelled` or `done` booking back to `pending` or `paid`.
10. **Immortal Field Tampering**: Customer attempts to change `createdAt`, `code`, `pkgId`, `total`, or `customerUid` during an update.
11. **Value Poisoning**: Customer submits `paymentProofDataUrl` exceeding 350KB or `notes` exceeding 500 chars or `total: -500`.
12. **Privilege Escalation**: Non-admin user attempts to create `/admins/{uid}` or modify `/packages/{id}` or `/blockedDates/{date}`.
