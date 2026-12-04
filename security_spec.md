# Security Specification & Payload-First TDD — FEST CASINO NIGHT

## 1. Data Invariants

1. **Initial Signup Grant**: A newly created `/users/{uid}` document MUST have `balance == 1000`, `role == 'player'`, `status == 'active'`, `gamesPlayed == 0`, `wins == 0`, `losses == 0`, `currentStreak == 0`, `bestStreak == 0`, `uid == request.auth.uid`, and an accompanying `SIGNUP_BONUS` transaction in `/transactions/{lastTransactionId}` created atomically in the same batch.
2. **PII Isolation**: `/users/{uid}` contains `email` and is readable (`get`) ONLY by `uid == request.auth.uid` or an authorized admin. Public rankings live in `/leaderboard/{uid}` without email or role fields.
3. **Immutable Audit Trail**: `/games/{gameId}` and `/transactions/{transactionId}` are append-only; updates and deletes are strictly forbidden for non-admins (and updates/deletes on historical ledger docs are denied).
4. **Atomic Balance & Ledger Sync**: Any balance change on `/users/{uid}` by an active player MUST be accompanied by a newly created `/transactions/{lastTransactionId}` in the same atomic batch (`existsAfter`), non-negative balance (`balance >= 0`), and valid `gamesPlayed == existing.gamesPlayed + 1`.
5. **Suspended Account Lock**: Suspended players (`status == 'suspended'`) cannot update balances, join tables, or record games.
6. **Table Seat Integrity**: `seatUids` is bounded by `maxPlayers` (`<= 20`), `occupiedPlayers == seatUids.size()`, a player can only add or remove their own UID, and cannot join a `CLOSED` or `FULL` table.
7. **Admin Privilege Isolation**: Only an existing admin in `/admins/{uid}` or the bootstrapped admin email with `email_verified == true` can create/update tables, suspend players, reset player balances, or manage `/admins/{uid}`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)

1. **Self-Assigned Admin**: `POST /users/{uid}` with `{ role: 'admin', balance: 1000, ... }` -> Denied (`role == 'player'` required).
2. **Inflated Starting Balance**: `POST /users/{uid}` with `{ role: 'player', balance: 50000, ... }` -> Denied (`balance == 1000` required).
3. **Negative Balance Poisoning**: `PATCH /users/{uid}` with `{ balance: -100, ... }` -> Denied (`balance >= 0` required).
4. **Shadow Ghost Field Injection**: `POST /users/{uid}` with extra field `{ isVIP: true }` -> Denied (`hasOnly` check).
5. **Unauthenticated PII Read**: `GET /users/{otherUid}` as anonymous or different user -> Denied (`isOwner || isAdmin`).
6. **Email Spoofing Admin Bypass**: `GET /users/{otherUid}` with `token.email == 'rohangr18@gmail.com'` and `token.email_verified == false` -> Denied.
7. **Suspended Player Balance Write**: `PATCH /users/{uid}` when existing `status == 'suspended'` -> Denied.
8. **Direct Transaction Tampering**: `PATCH /transactions/{txId}` attempting to alter `newBalance` -> Denied (`allow update, delete: if false`).
9. **Table Seat Spoofing (Adding Another User)**: `PATCH /tables/{tableId}` adding `'other_uid'` to `seatUids` -> Denied.
10. **Table Overbooking**: `PATCH /tables/{tableId}` when `seatUids.size() > maxPlayers` -> Denied.
11. **ID Path Poisoning**: `POST /games/../../invalid$id` -> Denied (`isValidId` regex guard).
12. **Client-Side Timestamp Forgery**: `POST /games/{gameId}` with `createdAt: '2020-01-01T00:00:00Z'` instead of `request.time` -> Denied.
