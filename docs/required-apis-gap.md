# Fixxer Technician App — API Gap Analysis

Status of the mobile app's integration against the `fixxer-backend`
`technician-platform` module (all routes mounted at `/v1/*`, no `/api` prefix).

- **Backend base URL:** `EXPO_PUBLIC_API_URL` (default `http://localhost:3000`, backend `.env` sets `PORT=3000`).
- Legend: ✅ wired & used in a screen · 🟡 client written, not surfaced in UI · ❌ missing on backend.

---

## 1. APIs that exist AND are wired up

These endpoints have a typed client in `src/lib/api/*` and are called from a screen/flow.

| Endpoint | Used by | Notes |
|---|---|---|
| `POST /v1/auth/send-otp` | Login | Returns `devOtp` in non-prod; shown on verify screen |
| `POST /v1/auth/verify-otp` | OTP verify | Stores tokens + user, creates technician if new |
| `POST /v1/auth/refresh` | API client | Transparent 401 refresh in `client.ts` |
| `POST /v1/auth/logout` | Profile → Sign out | Revokes refresh token |
| `GET  /v1/onboarding/progress` | Auth context, verification | Drives the route guard (onboarding vs tabs) |
| `POST /v1/onboarding/check-pincode` | Profile setup | Live serviceability check |
| `POST /v1/onboarding/profile` | Profile setup | name / pincode / experience / categories |
| `POST /v1/onboarding/service-categories` | Profile setup | Persists selected trades |
| `POST /v1/onboarding/pay-joining-fee` | Verification | Creates ₹2400 gateway order |
| `POST /v1/onboarding/payment/webhook` | Verification (dev) | **Self-confirmed in dev** — see gap P0-2 |
| `POST /v1/verification/upload-document` | Verification | ID document (Aadhaar/PAN/DL) |
| `GET  /v1/profile` | Profile tab | Full technician profile |
| `PUT  /v1/profile` | Profile tab | Edit name / UPI / bank details |
| `POST /v1/profile/profile-picture` | Profile setup | Best-effort until real upload exists |
| `GET  /v1/dashboard` | Schedule | Today's earnings + counts |
| `GET  /v1/jobs` | Schedule | Requests / in-progress / upcoming buckets |
| `GET  /v1/jobs/available` | Schedule | Open marketplace offers (pincode + category) |
| `GET  /v1/jobs/:id` | Job details / diagnosis / payment | Formatted detail |
| `POST /v1/jobs/:id/claim` | Job details | First-wins pickup of OPEN jobs |
| `POST /v1/jobs/:id/accept` | Job details | |
| `POST /v1/jobs/:id/reject` | Job details | |
| `POST /v1/jobs/:id/status` | Job details, diagnosis | EN_ROUTE → IN_PROGRESS → COMPLETED |
| `POST /v1/jobs/:id/arrival` | Job details | Sends GPS (see gap P1-3) |
| `POST /v1/jobs/:id/generate-otp` | Diagnosis | Completion OTP (`devOtp` in dev) |
| `POST /v1/jobs/:id/verify-otp` | Diagnosis | Marks job COMPLETED |
| `POST /v1/jobs/:id/customer-signature` | Diagnosis | Signature fallback |
| `POST /v1/jobs/:id/completion` | Diagnosis | Labour/parts/remarks/images invoice |
| `POST /v1/jobs/:id/payment` | Payment | CASH / UPI / CARD |
| `POST /v1/jobs/:id/close` | Job details, payment | Requires OTP/signature + payment |
| `GET  /v1/earnings` | Earnings | daily / weekly / monthly summary |
| `GET  /v1/earnings/history` | Earnings | Payout list |
| `GET  /v1/notifications` | Alerts tab | Tap NEW_JOB → opens job |
| `POST /v1/notifications/read` | Alerts tab | Mark all / selected read |
| `POST /v1/notifications/register-token` | Root layout (when ready) | Expo push token |
| `POST /v1/profile/availability` | Schedule toggle | AVAILABLE / UNAVAILABLE |

---

## 2. APIs that exist but are NOT wired yet

Available on the backend (client stub may or may not exist); not surfaced in the UI.

| Endpoint | Why not wired | Suggested use |
|---|---|---|
| `GET /v1/onboarding/status` | `progress` is used instead (superset with `percent`) | Redundant |
| `POST /v1/onboarding/events` | Analytics breadcrumbs | Fire on step transitions (`PROFILE_STARTED`, etc.) |
| `GET /v1/dashboard/stats` | UI shows summary only | Add a status-breakdown / weekly chart on Schedule |
| `GET /v1/verification/status` | Verification screen relies on onboarding progress | Show per-document status + rejection reasons |
| `GET /v1/earnings/:id` | List is enough for now | Earning detail screen |
| `GET /v1/admin/*` (12 routes) | Admin/back-office only | Not part of the technician app |

---

## 3. APIs the mobile app needs but the backend DOESN'T have

Ordered by launch priority.

### P0 — blocks go-live

1. **File/media upload endpoint** (e.g. `POST /v1/uploads` → returns a hosted CDN URL).
   Today the profile photo, ID documents, proof-of-work images and the customer
   signature all send a **local device URI** as `fileUrl`/`photoUrl`/`signatureUrl`
   (see `src/lib/media.ts`). The backend stores an unusable path and admins cannot
   review documents. A signed-upload flow (Cloudinary/S3 — Cloudinary creds already
   exist in the backend `.env`) is required.

2. **Real joining-fee payment confirmation.**
   `pay-joining-fee` returns a mock gateway order and the only way to mark it paid is
   the **public** `payment/webhook`, which the app currently calls itself in dev
   (`confirmPaymentMock`). Production needs a real gateway checkout (Razorpay/PhonePe
   SDK) plus a **signature-verified** server-side webhook. The client must never be
   able to self-confirm payment.

3. **SMS OTP delivery.**
   `send-otp` only logs / returns `devOtp` in non-production (no SMS provider wired).
   Verify works, but real users can't receive a code. Integrate an SMS gateway
   (MSG91/Twilio) behind `send-otp`.

### P1 — needed shortly after launch

4. **Device location / live tracking.**
   `arrival` accepts `lat/lng` but the app sends a hardcoded default
   (`DEFAULT_GPS`, no `expo-location`). Needs (a) `expo-location` on the client and
   (b) optionally a periodic location-update endpoint for live ETA/routing.

5. **Session/`me` endpoint** (`GET /v1/auth/me` → user + technician).
   The app reconstructs identity from the cached `verify-otp` payload + onboarding
   progress. A single source-of-truth endpoint would simplify rehydration and avoid
   stale cached users.

~~Availability toggle~~ and ~~push token registration~~ are now wired
(`POST /v1/profile/availability`, `POST /v1/notifications/register-token`).

### P2 — nice to have

8. **Job list pagination & date-range filters** — `GET /v1/jobs` returns everything;
   Schedule filters client-side. Add `?from&to&page&limit`.
9. **AMC/warranty detail** — cards read `isAmc` but there's no endpoint exposing the
   plan, coverage, or pricing rules referenced in the design.
10. **Notification unread count** (`GET /v1/notifications/unread-count`) for a tab badge.
11. **Reschedule / cancel-with-reason** beyond the binary accept/reject.
12. **Ratings & reviews** feed for the technician's completed jobs.

---

## Operational prerequisites (not API gaps, but required to run)

- **MongoDB** running (backend `.env` → `mongodb://localhost:27017/fixxer`).
- **Allowed pincodes must be seeded** or `onboarding/profile` rejects every address.
  Run the backend script `src/scripts/seed-allowed-pincodes.ts`.
- Start the backend on port **3000** (its `.env` sets `PORT=3000`; note `main.ts`
  defaults to `8080` if `PORT` is unset).
- A technician only reaches the main tabs after an **admin approves their ID**
  (`POST /v1/admin/verification/approve/:id`), which flips `idVerified`/`isActive`.
  Until then the app correctly parks them on the "Under Review" onboarding screen.
