# Security Specification — Gaming World (دنیای بازی)

## 1. Data Invariants
1. Default-deny catch-all (`match /{document=**} { allow read, write: if false; }`) blocks all undeclared paths.
2. Only verified admins (`request.auth.token.email_verified == true` and either matching the bootstrapped admin email `kiarashpouyafard0@gmail.com` or existing in `/admins/{uid}`) may create, update, or delete `/articles`, `/games`, or `/settings`.
3. Draft articles (`status == 'draft'`) are never readable or listable by non-admin visitors.
4. Newsletter subscriber emails (`/subscribers/{subscriberId}`) contain PII: public users may only `create` valid subscriber records with `createdAt == request.time`; only verified admins may `get`, `list`, or `delete` subscribers.
5. Every document ID path variable is validated by `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars) on single-document operations.
6. Every string and array field enforces strict type and `.size()` boundary checks, and every `create` validates exact allowed/required keys to prevent shadow fields.
7. Every `update` wraps logic inside the entity validation helper `isValid[Entity](incoming())` and enforces `affectedKeys().hasOnly(...)` plus immutable `createdAt` / `id` and `updatedAt == request.time`.
8. `/admins/{uid}` is never client-writable.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated article creation**: `{ title: "Hack" }` without auth -> `PERMISSION_DENIED`.
2. **Spoofed admin email (unverified)**: `email: "kiarashpouyafard0@gmail.com", email_verified: false` writing to `/games/g1` -> `PERMISSION_DENIED`.
3. **Shadow field on article create**: valid article + `{ isVerified: true }` -> `PERMISSION_DENIED`.
4. **Oversized ID poisoning**: `PUT /games/${'a'.repeat(300)}` -> `PERMISSION_DENIED`.
5. **Invalid characters in ID**: `PUT /articles/bad$id!` -> `PERMISSION_DENIED`.
6. **Public reading draft article**: unauthenticated `GET /articles/draft-1` (`status: 'draft'`) -> `PERMISSION_DENIED`.
7. **Public scraping subscribers**: unauthenticated or non-admin `LIST /subscribers` -> `PERMISSION_DENIED`.
8. **Invalid email on newsletter signup**: `POST /subscribers/sub-1` with `{ email: "not-an-email" }` -> `PERMISSION_DENIED`.
9. **Client-spoofed timestamp on create**: `POST /subscribers/sub-1` with `createdAt` != `request.time` -> `PERMISSION_DENIED`.
10. **Immutable field tampering on update**: admin updates `/games/g1` changing `createdAt` or `id` -> `PERMISSION_DENIED`.
11. **Value poisoning on game score**: admin updates `/games/g1` with `score: 99` (> 10) or `platforms: ["a","b","c","d","e","f","g"]` (> 6) -> `PERMISSION_DENIED`.
12. **Self-escalation to admin**: user attempts `SET /admins/{theirUid}` -> `PERMISSION_DENIED`.

## 3. Red Team Audit Summary
- **Identity Spoofing**: Closed via `request.auth.token.email_verified == true` check in `isAdmin()` and forbidding client writes to `/admins`.
- **Shadow Update / Ghost Fields**: Closed via `keys().hasAll(...) && keys().hasOnly(...)` on `create` and `affectedKeys().hasOnly(...)` + `isValid[Entity]()` on `update`.
- **PII Leakage**: Closed by isolating emails in `/subscribers` with `allow get, list, delete: if isAdmin();`.
- **Query Scraping**: Closed by enforcing `resource.data.status == 'published' || isAdmin()` on `/articles` `allow list` and `isAdmin()` on `/subscribers` `allow list`.
- **Resource Poisoning / DoW**: Closed by enforcing `isValidId()`, `.size()` bounds on every string/list, and strict evaluation order (auth -> static validation -> relational check).
