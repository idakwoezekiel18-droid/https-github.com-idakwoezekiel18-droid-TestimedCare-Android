# TestiCare Pro Firestore Security Specification

## 1. Data Invariants
1. A hospital member, patient record, prescription record, or workspace sync snapshot cannot exist under `/hospitals/{orgId}/...` unless `/hospitals/{orgId}` exists and the authenticated caller is either the bootstrapped verified admin (`idakwoezekiel18@gmail.com`), a trusted `/admins/{uid}`, or an active member in `/hospitals/{orgId}/members/{request.auth.uid}`.
2. A user can never self-assign `ADMIN` role in `/users/{uid}`, `/admins/{uid}`, or `/hospitals/{orgId}/members/{uid}`.
3. Every PII-containing document (`/users/{uid}`, `/hospitals/{orgId}/patients/{patientId}`) is strictly unreadable by unauthenticated or non-member users.
4. All document IDs (`orgId`, `uid`, `patientId`, `rxId`, `backupId`) must satisfy `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).
5. All `createdAt` and `updatedAt` timestamps must match server `request.time`, and `createdAt`, `orgId`, `uid`, and `ownerUid` are immutable after creation.
6. A discharged patient (`treatmentStatus == 'DISCHARGED'`) cannot have clinical fields altered by non-admin staff without an explicit admin override.

## 2. "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unverified email spoofing**: Authenticated user with `email: "idakwoezekiel18@gmail.com"` and `email_verified: false` writing to `/admins/{uid}` -> DENIED.
2. **Self-assigned admin**: Non-admin user creating `/hospitals/{orgId}/members/{uid}` with `role: "ADMIN"` -> DENIED.
3. **Shadow / ghost field injection**: Member creating `/hospitals/{orgId}/patients/p1` with extra field `isVerified: true` -> DENIED.
4. **UID spoofing on user profile**: User A creating `/users/userB` with `uid: "userA"` -> DENIED.
5. **PII cross-user read**: Authenticated User A reading `/users/userB` -> DENIED.
6. **Non-member clinical scrape**: Authenticated User C (`not in members`) listing `/hospitals/{orgId}/patients` -> DENIED.
7. **ID poisoning**: Creating patient with 500-char ID or invalid characters `../admin` -> DENIED.
8. **Client timestamp forgery**: Creating patient with client-supplied `createdAt` not equal to `request.time` -> DENIED.
9. **Immutable orgId mutation**: Updating patient doc to change `orgId` to another hospital -> DENIED.
10. **Unbounded array / blob injection**: Creating prescription with 30 treatment items (`> 25`) or a 500KB string in `medication` (`> 300`) -> DENIED.
11. **Terminal state bypass**: Non-admin staff modifying `firstName` on a `DISCHARGED` patient -> DENIED.
12. **Blanket list query**: Non-member running `list` on `/hospitals/{orgId}/workspaceBackups` -> DENIED.
