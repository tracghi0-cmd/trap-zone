# Security Specification — NHẢY ĐI CƯNG Leaderboard

## 1. Data Invariants
- Every document in `/leaderboard/{entryId}` stores public, non-PII ranking fields only (`ownerUid`, `nickname`, `bestLevel`, `totalDeaths`, `selectedChar`, `createdAt`, `updatedAt`). No emails, phones, or addresses are ever stored.
- Document ID `entryId` MUST match `request.auth.uid` and `ownerUid`, guaranteeing one record per authenticated player.
- `nickname` length is strictly bounded to `1..10` characters.
- `bestLevel` is strictly an integer in `0..200`.
- `totalDeaths` is strictly an integer in `0..999999`.
- `selectedChar` MUST be one of `blob`, `duck`, `potato`, `uncle`, `poop`, `chicken`.
- `createdAt` is immutable and must equal `request.time` on creation; `updatedAt` must equal `request.time` on both create and update.
- No deletes are allowed by clients.
- Unknown shadow fields are rejected via `keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update.

## 2. Adversarial "Dirty Dozen" Payloads (All Must Return `PERMISSION_DENIED`)
1. **Unauthenticated create**: missing `request.auth`.
2. **Unverified email create**: `request.auth.token.email_verified == false`.
3. **UID spoofing**: `entryId` differs from `request.auth.uid` or `ownerUid != request.auth.uid`.
4. **Oversized nickname**: `nickname` with 11+ characters (`"AAAAAAAAAAAA"`).
5. **Blank nickname**: `nickname: ""`.
6. **Out-of-range level**: `bestLevel: 999` or `-1`.
7. **Negative deaths**: `totalDeaths: -5`.
8. **Invalid character enum**: `selectedChar: "hacker"`.
9. **Shadow field injection**: adding `isAdmin: true` or `role: "owner"`.
10. **Forged client timestamp**: `updatedAt` not equal to `request.time`.
11. **Cross-user update**: user A attempts to update `/leaderboard/{userB}`.
12. **Client deletion**: authenticated user attempts `delete` on their own or another record.
