# Fixxer Backend — Technician Platform API Reference

> **Source of truth:** `fixxer-backend/src/technician-platform/`  
> **Last audited:** 2026-07-12  
> **Audience:** Fixxer-mobile (React Native / Expo) client integration

---

## Table of Contents

1. [Base URL & Path Prefix](#base-url--path-prefix)
2. [Authentication](#authentication)
3. [Guards & Access Control](#guards--access-control)
4. [Environment Variables (Mobile Client)](#environment-variables-mobile-client)
5. [Onboarding State Machine](#onboarding-state-machine)
6. [Job Status Flow](#job-status-flow)
7. [API Endpoints](#api-endpoints)
   - [Auth](#auth-v1auth)
   - [Onboarding](#onboarding-v1onboarding)
   - [Verification](#verification-v1verification)
   - [Dashboard](#dashboard-v1dashboard)
   - [Jobs](#jobs-v1jobs)
   - [Earnings](#earnings-v1earnings)
   - [Notifications](#notifications-v1notifications)
   - [Profile](#profile-v1profile)
   - [Admin](#admin-v1admin)
8. [Data Models (Key Fields)](#data-models-key-fields)
9. [Implementation Status](#implementation-status)
10. [Known Issues & Integration Notes](#known-issues--integration-notes)

---

## Base URL & Path Prefix

There is **no global API prefix** configured in `main.ts`. Each controller declares its own path.

| API surface | Path pattern | Example |
|---|---|---|
| **Technician platform** (this doc) | `v1/<module>` | `POST /v1/auth/send-otp` |
| **Legacy customer/admin APIs** | `api/v1/<module>` | `POST /api/v1/auth/login` |

**Default server:** `http://localhost:3000` (from `.env` `PORT=3000`; `main.ts` falls back to `8080` if unset).

**Mobile client recommendation:** Configure a single `API_BASE_URL` and append `/v1/...` for all technician-platform calls. Do **not** use `/api/v1/` for technician endpoints.

---

## Authentication

Technician auth is **phone OTP–based** with JWT access tokens and opaque refresh tokens.

### Flow

```mermaid
sequenceDiagram
    participant App as Mobile App
    participant API as Backend

    App->>API: POST /v1/auth/send-otp { phone }
    API-->>App: { sent, devOtp? } (dev only)

    App->>API: POST /v1/auth/verify-otp { phone, otp }
    API-->>App: { accessToken, refreshToken, user, isNew }

    Note over App: Store tokens securely

    App->>API: GET /v1/onboarding/status (Authorization: Bearer <accessToken>)
    API-->>App: onboarding status

    App->>API: POST /v1/auth/refresh { refreshToken }
    API-->>App: { accessToken, refreshToken } (rotated)

    App->>API: POST /v1/auth/logout { refreshToken }
    API-->>App: (revokes refresh token)
```

### Token Details

| Token | Format | Default TTL | Storage |
|---|---|---|---|
| Access token | JWT (`Bearer`) | `15m` (`JWT_ACCESS_EXPIRES_IN`) | Memory / secure store |
| Refresh token | 96-char hex string | `30d` (`JWT_REFRESH_EXPIRES_IN`) | Secure persistent store |

**JWT payload:** `{ sub: userId, phone, role }`  
**Validated by:** `AuthGuard('jwt')` → `request.user = { userId, phone, role }`

### First-time Login Side Effects

On successful OTP verification (`TechnicianAuthService.verifyOtp`):

1. Creates a `User` with `role: TECHNICIAN` if phone is new.
2. Creates a `Technician` profile if none exists (`onboardingStatus: DRAFT`, `isActive: false`, `verificationStatus: NOT_REQUESTED`).
3. Logs `OTP_VERIFIED` onboarding analytics event.
4. Returns `isNew: true` for brand-new technicians.

**Conflict:** If phone is registered as a customer (`role` not `TECHNICIAN` or `ADMIN`), returns `409 Conflict`.

---

## Guards & Access Control

### Guard Stack

| Guard | Applied to | Behavior |
|---|---|---|
| `AuthGuard('jwt')` | Most protected routes | Validates Bearer JWT; populates `request.user` |
| `TechnicianGuard` | Technician routes | Requires `user.role === 'TECHNICIAN'`; loads `request.technician` via `TechniciansService.findByUserId` |
| `RequireActiveTechnician()` | Dashboard, Jobs, Earnings | Metadata flag read by `TechnicianGuard`; requires `technician.isActive && technician.idVerified` |
| `RolesGuard` + `@Roles('ADMIN')` | Admin routes | Requires `user.role === 'ADMIN'` |

### Decorators

| Decorator | Resolves to |
|---|---|
| `@CurrentTechnician()` | `request.technician` (Technician document) |
| `@CurrentUser()` | `request.user` (JWT payload) |

### Access Tiers

| Tier | Routes | Requirement |
|---|---|---|
| **Public** | `send-otp`, `verify-otp`, `refresh`, `logout`, `check-pincode`, `payment/webhook` | None |
| **Authenticated technician** | Onboarding (most), Verification, Profile, Notifications | JWT + TechnicianGuard |
| **Active technician** | Dashboard, Jobs, Earnings | JWT + TechnicianGuard + `isActive && idVerified` |
| **Admin** | `v1/admin/*` | JWT + `role: ADMIN` |

---

## Environment Variables (Mobile Client)

These are **backend** env vars that affect mobile integration. The mobile app needs its own `API_BASE_URL`; the rest are documented for local dev alignment.

| Variable | Default | Used by | Mobile impact |
|---|---|---|---|
| `PORT` | `8080` (code) / `3000` (.env) | Server listen port | Set `API_BASE_URL` accordingly |
| `NODE_ENV` | — | OTP, notifications, job OTP | In `development`, OTP codes are logged and returned as `devOtp` |
| `JWT_SECRET` | `fallback_secret_key` | JWT signing | Must match across environments |
| `JWT_ACCESS_EXPIRES_IN` | `15m` | Access token TTL | Client should refresh before expiry |
| `JWT_REFRESH_EXPIRES_IN` | `30d` | Refresh token TTL | Determines re-login frequency |
| `PAYMENT_GATEWAY` | `RAZORPAY` | Joining fee orders | `RAZORPAY` \| `PHONEPE` \| `CASHFREE` |
| `RAZORPAY_KEY_ID` | `rzp_test` | Gateway payload | Needed for Razorpay SDK checkout |
| `MONGO_URI` | `mongodb://localhost:27017/fixxer` | Database | Not exposed to mobile |

### Suggested Mobile `.env`

```env
EXPO_PUBLIC_API_BASE_URL=http://localhost:3000
# For physical device testing, use your machine's LAN IP:
# EXPO_PUBLIC_API_BASE_URL=http://192.168.x.x:3000
```

---

## Onboarding State Machine

### Progress Steps (`OnboardingProgressHelper`)

| Step | Condition | User action |
|---|---|---|
| **1** | `!profileCompleted` | Submit profile (`POST /v1/onboarding/profile`) |
| **2** | No `serviceCategories` | Select categories (`POST /v1/onboarding/service-categories`) |
| **3** | `!joiningFeePaid` | Pay joining fee (`POST /v1/onboarding/pay-joining-fee` + webhook) |
| **4** | `!idVerified` | Upload ID docs (`POST /v1/verification/upload-document`); admin approves |
| **5** | All complete | Onboarding done |

**Progress percent:** Weighted across 5 flags (phone, profile, categories, joining fee, id verified).

### Technician Status Fields

| Field | Values | Notes |
|---|---|---|
| `onboardingStatus` | `DRAFT`, `SUBMITTED`, `UNDER_REVIEW`, `APPROVED`, `REJECTED`, `COMPLETED` | Set to `COMPLETED` on ID approval |
| `verificationStatus` | `NOT_REQUESTED`, `REQUESTED`, `PENDING`, `VERIFIED`, `REJECTED` | Driven by doc upload + admin review |
| `profileCompleted` | boolean | Set on profile save |
| `joiningFeePaid` | boolean | Set via payment webhook |
| `idVerified` | boolean | Set on admin doc approval |
| `isActive` | boolean | Set `true` on ID approval; created as `false` on first login |

### Onboarding Analytics Events

Defined in `constants.ts` `ONBOARDING_EVENTS`:

`OTP_SENT`, `OTP_VERIFIED`, `PROFILE_STARTED`, `PROFILE_COMPLETED`, `JOINING_FEE_INITIATED`, `JOINING_FEE_SUCCESS`, `ID_REQUESTED`, `ID_UPLOADED`, `ID_VERIFIED`, `ONBOARDING_COMPLETED`

### Joining Fee

- **Amount:** ₹2,400 (`JOINING_FEE_AMOUNT`)
- **Flow:** `pay-joining-fee` creates a `PaymentOrder` → client completes gateway checkout → `payment/webhook` marks order `PAID` and sets `joiningFeePaid: true`

---

## Job Status Flow

### Assignment Lifecycle

```mermaid
stateDiagram-v2
    [*] --> PENDING_ACCEPTANCE: Admin assigns job
    PENDING_ACCEPTANCE --> ACCEPTED: Technician accepts
    PENDING_ACCEPTANCE --> DECLINED: Technician rejects
    DECLINED --> CONFIRMED: Booking unassigned
```

### Job Status (`JOB_STATUS_FLOW`)

Sequential transitions enforced by `POST /v1/jobs/:jobId/status`:

```
ASSIGNED → EN_ROUTE → IN_PROGRESS → COMPLETED → PAYMENT_COLLECTED
```

| Status | How reached |
|---|---|
| `ASSIGNED` | Admin assignment or technician accept |
| `EN_ROUTE` | `POST .../arrival` or `POST .../status` |
| `IN_PROGRESS` | `POST .../status` (sets `availabilityStatus: ON_JOB`) |
| `COMPLETED` | `POST .../status` **or** `POST .../verify-otp` |
| `PAYMENT_COLLECTED` | `POST .../status` **or** `POST .../payment` |

### Job Completion Sub-flow

After job is in progress:

1. `POST .../generate-otp` — generates 6-digit OTP (hashed); **SMS not sent** (logged in dev)
2. `POST .../verify-otp` — verifies OTP; sets `status: COMPLETED`
3. `POST .../customer-signature` — stores `customerSignatureUrl`
4. `POST .../completion` — stores labour/parts charges and images
5. `POST .../payment` — records payment method; sets `status: PAYMENT_COLLECTED`; creates earning record
6. `POST .../close` — requires OTP verified **or** signature + payment done; sets `jobClosed: true`

### Job List Filters

`GET /v1/jobs?filter=` accepts: `ASSIGNED`, `COMPLETED`, `CANCELLED`, `TODAY` (case-insensitive).

---

## API Endpoints

All paths are relative to `API_BASE_URL`. Request/response bodies are JSON unless noted.

### Auth (`v1/auth`)

| Method | Path | Auth | Status | Description |
|---|---|---|---|---|
| `POST` | `/v1/auth/send-otp` | Public | **Partial** | Send OTP to phone. Body: `{ phone }`. Returns `{ sent, devOtp? }`. |
| `POST` | `/v1/auth/verify-otp` | Public | **Complete** | Verify OTP, issue tokens. Body: `{ phone, otp }`. Returns `{ accessToken, refreshToken, user, isNew }`. |
| `POST` | `/v1/auth/refresh` | Public | **Complete** | Rotate tokens. Body: `{ refreshToken }`. Returns `{ accessToken, refreshToken }`. |
| `POST` | `/v1/auth/logout` | Public | **Complete** | Revoke refresh token. Body: `{ refreshToken }`. |

**`user` object shape (verify-otp response):**

```json
{
  "_id": "...",
  "phone": "+91...",
  "role": "TECHNICIAN",
  "fullName": "...",
  "technician": {
    "id": "...",
    "name": "...",
    "phone": "...",
    "onboardingStatus": "DRAFT",
    "verificationStatus": "NOT_REQUESTED",
    "profileCompleted": false,
    "joiningFeePaid": false,
    "idVerified": false,
    "isActive": false
  }
}
```

---

### Onboarding (`v1/onboarding`)

| Method | Path | Auth | Status | Description |
|---|---|---|---|---|
| `GET` | `/v1/onboarding/status` | JWT + Tech | **Complete** | Current step and flags. |
| `GET` | `/v1/onboarding/progress` | JWT + Tech | **Complete** | Status + `percent` (0–100). |
| `POST` | `/v1/onboarding/check-pincode` | Public | **Complete** | Body: `{ pincode }`. Returns `{ allowed, city? }`. |
| `POST` | `/v1/onboarding/profile` | JWT + Tech | **Complete** | Save profile. Body: `{ name, address, city, pincode, experience, aadhaarNumber, panNumber, serviceCategories?, categories? }`. |
| `POST` | `/v1/onboarding/service-categories` | JWT + Tech | **Complete** | Body: `{ categories: string[] }`. |
| `POST` | `/v1/onboarding/pay-joining-fee` | JWT + Tech | **Stubbed** | Creates payment order. Returns `{ orderId, amount: 2400, gateway, gatewayOrder }`. Gateway payload is mocked. |
| `POST` | `/v1/onboarding/payment/webhook` | Public | **Partial** | Payment callback. Body: `{ orderId?, gatewayOrderId?, status?, event? }`. No signature verification. |
| `POST` | `/v1/onboarding/events` | JWT + Tech | **Complete** | Client-side analytics. Body: `{ event, step?, metadata? }`. |

---

### Verification (`v1/verification`)

| Method | Path | Auth | Status | Description |
|---|---|---|---|---|
| `POST` | `/v1/verification/upload-document` | JWT + Tech | **Complete** | Body: `{ documentType, fileUrl }`. `documentType`: `AADHAAR` \| `PAN` \| `DRIVING_LICENSE`. Returns `{ status: 'PENDING', documentId }`. |
| `GET` | `/v1/verification/status` | JWT + Tech | **Complete** | Returns `{ status, documents[] }`. |

> **Note:** Document upload expects a pre-uploaded `fileUrl` (e.g. from Cloudinary). There is no multipart upload endpoint in technician-platform.

---

### Dashboard (`v1/dashboard`)

Requires **active technician** (`isActive && idVerified`).

| Method | Path | Auth | Status | Description |
|---|---|---|---|---|
| `GET` | `/v1/dashboard` | JWT + Active | **Complete** | Returns `{ todaysJobs, earnings, completedJobs, pendingJobs, rating: 0, completionRate }`. |
| `GET` | `/v1/dashboard/stats` | JWT + Active | **Complete** | Returns `{ statusBreakdown[], weeklyEarnings }`. |

---

### Jobs (`v1/jobs`)

Requires **active technician**.

| Method | Path | Auth | Status | Description |
|---|---|---|---|---|
| `GET` | `/v1/jobs` | JWT + Active | **Complete** | List jobs. Query: `?filter=ASSIGNED\|COMPLETED\|CANCELLED\|TODAY`. |
| `GET` | `/v1/jobs/available` | JWT + Active | **Complete** | Open marketplace jobs matching tech pincode + categories (`dispatchStatus=OPEN`). |
| `GET` | `/v1/jobs/:jobId` | JWT + Active | **Complete** | Job detail with `customer`, `address`, `problem`, `estimatedAmount`, `location`, `otpRequired`. Also allows viewing eligible OPEN jobs. |
| `POST` | `/v1/jobs/:jobId/claim` | JWT + Active | **Complete** | Atomic first-wins claim of an OPEN job → `ASSIGNED` + `ACCEPTED`. Returns 409 if taken. |
| `POST` | `/v1/jobs/:jobId/accept` | JWT + Active | **Complete** | Accept pending admin assignment. |
| `POST` | `/v1/jobs/:jobId/reject` | JWT + Active | **Complete** | Body: `{ reason }`. Declines, re-opens dispatch, rebroadcasts. |
| `POST` | `/v1/jobs/:jobId/status` | JWT + Active | **Complete** | Body: `{ status }`. Enforces sequential `JOB_STATUS_FLOW`. |
| `POST` | `/v1/jobs/:jobId/arrival` | JWT + Active | **Complete** | Body: `{ lat, lng }`. Sets `EN_ROUTE` + GPS. |
| `POST` | `/v1/jobs/:jobId/generate-otp` | JWT + Active | **Partial** | Generates OTP; SMS not integrated. Returns `{ sent, devOtp? }`. |
| `POST` | `/v1/jobs/:jobId/verify-otp` | JWT + Active | **Complete** | Body: `{ otp }`. Sets `COMPLETED`. |
| `POST` | `/v1/jobs/:jobId/customer-signature` | JWT + Active | **Complete** | Body: `{ signatureUrl }`. |
| `POST` | `/v1/jobs/:jobId/completion` | JWT + Active | **Complete** | Body: `{ labourCharge, partsCharge, remarks, images[] }`. |
| `POST` | `/v1/jobs/:jobId/payment` | JWT + Active | **Complete** | Body: `{ method: 'CASH'\|'UPI'\|'CARD' }`. Records earning. |
| `POST` | `/v1/jobs/:jobId/close` | JWT + Active | **Complete** | Finalizes job. Requires OTP/signature + payment. |

---

### Earnings (`v1/earnings`)

Requires **active technician**.

| Method | Path | Auth | Status | Description |
|---|---|---|---|---|
| `GET` | `/v1/earnings` | JWT + Active | **Complete** | Summary. Query: `?period=daily\|weekly\|monthly`. Returns `{ period, total, transactions }`. |
| `GET` | `/v1/earnings/history` | JWT + Active | **Complete** | All earning records, newest first. |
| `GET` | `/v1/earnings/:id` | JWT + Active | **Complete** | Single earning by ID. |

---

### Notifications (`v1/notifications`)

| Method | Path | Auth | Status | Description |
|---|---|---|---|---|
| `GET` | `/v1/notifications` | JWT + Tech | **Complete** | List in-app notifications. |
| `POST` | `/v1/notifications/read` | JWT + Tech | **Complete** | Body: `{ notificationIds?: string[] }`. Mark read (all unread if IDs omitted). |
| `POST` | `/v1/notifications/register-token` | JWT + Tech | **Complete** | Body: `{ token }` — Expo push token; used for NEW_JOB alerts. |

---

### Profile (`v1/profile`)

| Method | Path | Auth | Status | Description |
|---|---|---|---|---|
| `GET` | `/v1/profile` | JWT + Tech | **Complete** | Full technician document. |
| `PUT` | `/v1/profile` | JWT + Tech | **Complete** | Update `{ name, address, city, profilePhotoUrl, bankDetails, upiId, email }`. |
| `POST` | `/v1/profile/profile-picture` | JWT + Tech | **Complete** | Body: `{ photoUrl }`. |
| `POST` | `/v1/profile/availability` | JWT + Tech | **Complete** | Body: `{ status: 'AVAILABLE'\|'UNAVAILABLE'\|'ON_JOB' }`. |

---

### Admin (`v1/admin`)

Requires `role: ADMIN`. Intended for admin web panel, not mobile.

| Method | Path | Status | Description |
|---|---|---|---|
| `GET` | `/v1/admin/technicians` | **Complete** | Query: `?status=PENDING\|VERIFIED\|ACTIVE\|INACTIVE&city&pincode`. |
| `GET` | `/v1/admin/technicians/:id` | **Complete** | Technician with jobs. |
| `PUT` | `/v1/admin/technicians/:id` | **Complete** | Update technician fields. |
| `POST` | `/v1/admin/technicians/:id/activate` | **Complete** | Set `isActive: true`. |
| `POST` | `/v1/admin/technicians/:id/deactivate` | **Complete** | Set `isActive: false`. |
| `POST` | `/v1/admin/technicians/:id/assign-job` | **Complete** | Body: `{ bookingId }`. Assigns job + sends notification. |
| `POST` | `/v1/admin/verification/request/:technicianId` | **Complete** | Request ID upload from technician. |
| `GET` | `/v1/admin/verifications` | **Complete** | Query: `?status`. List verification documents. |
| `POST` | `/v1/admin/verification/approve/:id` | **Complete** | Approve document; may complete onboarding. |
| `POST` | `/v1/admin/verification/reject/:id` | **Complete** | Body: `{ reason }`. |
| `POST` | `/v1/admin/onboarding-call` | **Complete** | Body: `{ technicianId, duration, outcome, notes? }`. |
| `GET` | `/v1/admin/onboarding-analytics` | **Complete** | Funnel metrics and drop-off analysis. |

---

## Data Models (Key Fields)

### Technician (selected)

| Field | Type | Notes |
|---|---|---|
| `userId` | ObjectId | Links to User |
| `phone` | string | Unique |
| `serviceCategories` | string[] | Onboarding step 2 |
| `skills` | string[] | Mirrored from categories |
| `serviceAreas` | string[] | Set from pincode |
| `availabilityStatus` | `AVAILABLE` \| `ON_JOB` \| `UNAVAILABLE` | |
| `bankDetails` | `{ accountName, accountNumber, ifsc, bankName }` | |
| `totalCompletedJobs` | number | Incremented on `PAYMENT_COLLECTED` |

### Booking / Job (selected)

| Field | Type | Notes |
|---|---|---|
| `assignmentStatus` | `PENDING_ACCEPTANCE` \| `ACCEPTED` \| `DECLINED` | |
| `status` | See job flow | |
| `otpRequired` | boolean | Default `true` |
| `completionData` | `{ labourCharge, partsCharge, remarks, images[] }` | |
| `paymentStatus` | `UNPAID` \| `PAID_CASH` \| `PAID_ONLINE` | |
| `jobClosed` | boolean | Set on close |

---

## Implementation Status

| Module | Overall | Notes |
|---|---|---|
| **Auth** | Complete (OTP partial) | OTP works; SMS provider not integrated |
| **Onboarding** | Partial | Profile/categories complete; payment gateway stubbed |
| **Verification** | Complete | Upload via URL; admin review works |
| **Dashboard** | Complete | `rating` hardcoded to `0` |
| **Jobs** | Complete (OTP partial) | Full lifecycle; job OTP SMS not integrated |
| **Job Completion** | Complete | Service works; controller is dead code (see issues) |
| **Earnings** | Complete | Auto-recorded on job payment |
| **Notifications** | Partial | In-app DB only; push/SMS stubbed |
| **Profile** | Complete | |
| **Admin** | Complete | Overlaps with legacy `api/v1/admin/technicians` |

**Status legend:**

- **Complete** — End-to-end logic with DB persistence
- **Partial** — Core logic works; external integration missing
- **Stubbed** — Returns mock data or logs to console
- **Dead** — Code exists but not registered/wired

---

## Known Issues & Integration Notes

### 1. Path prefix inconsistency (`v1/` vs `api/v1/`)

Technician-platform controllers use `v1/...` while the rest of the backend uses `api/v1/...`. Mobile must use `/v1/` for technician APIs. Mixing prefixes will result in 404s.

### 2. Dead `JobCompletionController`

`job-completion/job-completion.controller.ts` defines duplicate routes under `v1/jobs` but is **not registered** in `TechnicianPlatformModule.controllers`. All completion endpoints are served by `TechnicianJobsController` delegating to `JobCompletionService`. The standalone controller is dead code.

### 3. Mocked payment gateway

`pay-joining-fee` returns a fabricated `gatewayOrder` payload. No real Razorpay/PhonePe/Cashfree API calls are made. The webhook endpoint accepts any payload with matching `orderId` and no HMAC/signature check — **not production-safe**.

### 4. OTP SMS not integrated

Both auth OTP (`OtpService`) and job completion OTP (`JobCompletionService`) log codes to console in non-production. In production, OTP is generated but not delivered — mobile cannot complete OTP flows without a workaround.

### 5. Job status flow inconsistencies

- `POST .../arrival` sets `EN_ROUTE` directly, bypassing `updateStatus` sequential checks.
- `POST .../verify-otp` sets `COMPLETED`, potentially skipping `IN_PROGRESS`.
- `POST .../payment` sets `PAYMENT_COLLECTED`, which can conflict with `updateStatus` if used in parallel.
- Mobile should follow one consistent path (recommended: arrival → status transitions → completion sub-flow).

### 6. Duplicate admin technician APIs

Legacy `api/v1/admin/technicians` (`TechniciansController`) coexists with `v1/admin/technicians` (`TechnicianPlatformAdminController`). Different route shapes and behaviors; admin panel should standardize on one.

### 7. `Technician.isActive` schema default

Schema defaults `isActive: true`, but auth service creates new technicians with `isActive: false`. Rely on runtime values, not schema default.

### 8. No file upload endpoints

Verification and profile picture expect pre-uploaded URLs. Mobile needs a separate upload service (e.g. Cloudinary) before calling these endpoints.

### 9. JWT module config mismatch

`AuthModule` registers `JwtModule` with `expiresIn: '7d'`, but `TokenService.issueTokens` overrides with `JWT_ACCESS_EXPIRES_IN` (default `15m`). Effective access token TTL is **15 minutes**.

### 10. `RequireActiveTechnician` blocks pre-onboarding routes

Dashboard, jobs, and earnings require both `isActive` and `idVerified`. Technicians still in onboarding can only access auth, onboarding, verification, profile, and notifications endpoints.

### 11. Earnings route ordering

`GET /v1/earnings/history` is defined before `GET /v1/earnings/:id`, so `history` is not captured as an `:id` param. No issue currently, but worth noting if adding routes.

### 12. CORS

`main.ts` enables CORS with `origin: true` (reflects request origin). No mobile-specific config needed for Expo dev.

---

## Quick Integration Checklist (Mobile)

- [ ] Set `EXPO_PUBLIC_API_BASE_URL` to backend host (use LAN IP for device testing)
- [ ] Use `/v1/` prefix for all technician endpoints
- [ ] Store `accessToken` + `refreshToken` securely; refresh before 15m expiry
- [ ] Gate app navigation on `GET /v1/onboarding/status` after login
- [ ] Upload images to Cloudinary (or similar) before verification/profile calls
- [ ] In development, read `devOtp` from auth/job OTP responses for testing
- [ ] For joining fee in dev, manually call `POST /v1/onboarding/payment/webhook` with `{ orderId, status: 'PAID' }`
- [ ] Block dashboard/jobs UI until `isActive && idVerified` (or handle 403 gracefully)
