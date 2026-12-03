# SECURITY_MAP — Teach Me Platform

**Last updated:** 2026-07-22
**Auditor:** Staff Application Security Engineer
**Status:** Pre-launch Security Audit — Phase 1-2 COMPLETE, Phase 3 in progress

---

## [DATA_CLASSIFICATION]

| Data | Sensitivity | Storage | Transit | Regulation |
|------|-------------|---------|---------|------------|
| Passwords | **CRITICAL** | Supabase Auth (bcrypt) | TLS | NIST 800-63b |
| Auth Tokens (JWT) | **CRITICAL** | Supabase session | TLS (HttpOnly cookie ideal) | — |
| User PII (name, email, phone) | **HIGH** | Supabase profiles table | TLS | GDPR Art. 5, 6, 25 |
| Payment Data (CCP/BaridiMob #, transaction IDs) | **HIGH** | Supabase payments table | TLS | PCI-DSS scope (card data) |
| Student bookings & learning activity | **MEDIUM** | Supabase bookings table | TLS | — |
| Course content & materials | **MEDIUM** | Supabase Storage + tables | TLS | — |
| Tutors (public profiles) | **LOW** | Supabase tutors table | TLS (public read for verified) | — |
| Notifications | **LOW** | Supabase notifications table | TLS | — |
| Application logs | **MEDIUM** | Supabase logs table | TLS | Must NOT contain PII/tokens |

### Children's Data (COPPA Consideration)
- **Platform targets:** Algerian students (likely includes minors under 18)
- **Collected:** Name, email, learning activity, payment (via parent)
- **Action required:** Parental consent mechanism needed before COPPA applies; current implementation has NO age verification

---

## [THREAT_MODEL]

### Trust Boundaries

```
┌─────────────────────────────────────────────────────────────┐
│                     TRUST BOUNDARY 1                         │
│                    [User's Browser]                           │
│  ┌──────────┐    ┌──────────┐    ┌──────────┐              │
│  │  React   │───▶│   API    │───▶│ Supabase │              │
│  │ Frontend │    │  Client  │    │   Auth   │              │
│  └──────────┘    └──────────┘    └──────────┘              │
│       │               │               │                      │
│       │          TRUST BOUNDARY 2      │                     │
│       │         [Internet/TLS]         │                     │
│       │               │               │                      │
│  ┌────┴───────────────┴───────────────┴────┐               │
│  │           Supabase PostgreSQL            │               │
│  │         (RLS policies active)            │               │
│  └──────────────────────────────────────────┘               │
│                        TRUST BOUNDARY 3                      │
│                  [Server-side NestJS API]                    │
│  ┌──────────────────────────────────────────┐               │
│  │  NestJS API ←→ Supabase Client (anon key)│               │
│  │  ⚠️ anon key CANNOT bypass RLS           │               │
│  └──────────────────────────────────────────┘               │
└─────────────────────────────────────────────────────────────┘
```

### STRIDE Analysis

#### S — Spoofing (Identity Impersonation)

| Threat | Severity | Current Mitigation | Gap |
|--------|----------|-------------------|-----|
| Attacker registers with victim's email | **HIGH** | Supabase Auth rejects duplicate emails | ✅ OK |
| JWT token theft via XSS | **HIGH** | Token stored in memory (ApiClient.token) | ⚠️ No HttpOnly cookie — token in JS memory is accessible to XSS |
| Google OAuth token replay | **MEDIUM** | Supabase validates id_token server-side | ✅ OK |
| Session fixation after login | **MEDIUM** | Supabase rotates session tokens | ✅ OK |
| No email verification = fake accounts | **HIGH** | ❌ None | **MEDIUM GAP** — enable in Supabase dashboard |

#### T — Tampering (Data Integrity)

| Threat | Severity | Current Mitigation | Gap |
|--------|----------|-------------------|-----|
| Modify booking status without authorization | **CRITICAL** | `RolesGuard` checks admin role + existence check | ✅ OK |
| Inject malicious content in search fields | **HIGH** | `sanitize-html` strips all HTML from inputs; `sanitizeSearchQuery` escapes ILIKE | ✅ FIXED |
| Manipulate payment amount before submission | **HIGH** | Price calculated client-side | ⚠️ Server should verify price matches course rate |
| Tamper with tutor profile via IDOR | **MEDIUM** | `tutors.service.update` checks `user_id` match | ✅ OK |
| Modify other users' profiles | **HIGH** | `updateProfile` checks `userId !== requesterId` + field whitelist | ✅ OK |
| Upload malicious files via resources | **MEDIUM** | `validateUpload()` checks MIME type, extension, size | ✅ FIXED |

#### R — Repudiation (Denial of Actions)

| Threat | Severity | Current Mitigation | Gap |
|--------|----------|-------------------|-----|
| User denies making a booking | **MEDIUM** | `logger.audit('booking.created', studentId, ...)` | ✅ FIXED |
| Admin denies approving a payment | **MEDIUM** | `logger.audit('payment.verified', ...)` | ✅ FIXED |
| Failed login attempts not logged | **HIGH** | `logger.security('auth.login.failed', ...)` with email + reason | ✅ FIXED |
| No audit trail for admin actions | **HIGH** | `logger.audit()` for tutor verification/restriction | ✅ FIXED |

#### I — Information Disclosure

| Threat | Severity | Current Mitigation | Gap |
|--------|----------|-------------------|-----|
| Stack traces returned to client | **HIGH** | `HttpExceptionFilter` masks internal errors | ✅ FIXED |
| CORS `*` allows any origin to read responses | **HIGH** | Explicit `CORS_ORIGIN` env, fail-closed | ✅ FIXED |
| Supabase URL hardcoded as fallback | **MEDIUM** | Backend `supabase.ts` requires env vars, throws if missing | ✅ FIXED |
| Service worker caches API data | **MEDIUM** | SW never caches `/api/` or `supabase` paths | ✅ FIXED |
| Missing security headers (CSP, HSTS) | **HIGH** | Helmet.js with CSP, HSTS, X-Frame-Options | ✅ FIXED |
| Logger may log PII/tokens | **MEDIUM** | `logger.audit()` accepts structured meta | ⚠️ Log payload content is still developer-controlled |
| Error responses reveal internal state | **HIGH** | `HttpExceptionFilter` returns generic messages | ✅ FIXED |
| `npm audit` reveals known CVEs | **HIGH** | 0 vulnerabilities after fix | ✅ FIXED |

#### D — Denial of Service

| Threat | Severity | Current Mitigation | Gap |
|--------|----------|-------------------|-----|
| Brute-force login | **HIGH** | Global 60/min + auth-specific 3-5/5min | ✅ FIXED |
| Unbounded pagination (all records) | **MEDIUM** | `limit` capped at 100 in DTOs | ✅ OK |
| Multer DoS via nested field names | **HIGH** | npm audit fix updated multer | ✅ FIXED |
| brace-expansion DoS | **HIGH** | npm audit fix patched | ✅ FIXED |
| Large file uploads | **MEDIUM** | `validateUpload()` enforces 100MB max | ✅ FIXED |
| Resource exhaustion via questions API | **LOW** | Pagination in place | ✅ OK |

#### E — Elevation of Privilege

| Threat | Severity | Current Mitigation | Gap |
|--------|----------|-------------------|-----|
| Register as admin via client-supplied `role` | **CRITICAL** | `RegisterDto` role removed, forced `student` server-side | ✅ FIXED |
| IDOR: Create payment for any booking | **CRITICAL** | `booking.student_id === requesterId` check + duplicate + cancelled check | ✅ FIXED |
| IDOR: Answer questions as any tutor | **HIGH** | Validates via tutors table join, enforces ownership | ✅ FIXED |
| Tutor view other tutors' bookings | **HIGH** | Joins with tutors table to resolve correct UUID | ✅ FIXED |
| Admin restrict/verify tutor without ownership check | **MEDIUM** | `admin.service` uses tutor UUID directly + audit logging | ✅ OK |
| Self-promotion via profile update | **MEDIUM** | `ALLOWED_PROFILE_FIELDS` whitelist strips `role`/`user_id`/`id` | ✅ FIXED |

---

## [ATTACK_SURFACE]

### API Endpoints — Authentication Required

| Endpoint | Method | Auth | Role | IDOR Risk | Priority |
|----------|--------|------|------|-----------|----------|
| `/auth/register` | POST | No | — | ⚠️ **Role injection** | **CRITICAL** |
| `/auth/login` | POST | No | — | — | LOW |
| `/auth/google` | POST | No | — | — | LOW |
| `/users/profile` | GET | JWT | — | ✅ Own profile only | LOW |
| `/users/profile` | PUT | JWT | — | ⚠️ **Can set `role` field** | **HIGH** |
| `/users` | GET | JWT | admin | ✅ | LOW |
| `/tutors` | GET | No | — | ✅ Public (verified only) | LOW |
| `/tutors/:id` | GET | No | — | ✅ | LOW |
| `/tutors` | POST | JWT | — | ✅ Sets own user_id | LOW |
| `/tutors/:id` | PUT | JWT | — | ✅ Ownership check | LOW |
| `/courses` | GET | No | — | ✅ Paginated | LOW |
| `/courses` | POST | JWT | admin | ✅ | LOW |
| `/courses/:id` | PUT | JWT | admin | ✅ | LOW |
| `/courses/:id` | DELETE | JWT | admin | ✅ | LOW |
| `/bookings` | GET | JWT | — | ⚠️ **tutor_id filter mismatch** | **HIGH** |
| `/bookings` | POST | JWT | — | ⚠️ **Any tutor_id, course_id** | **HIGH** |
| `/bookings/:id/status` | PUT | JWT | admin | ⚠️ **No booking existence check** | MEDIUM |
| `/payments` | GET | JWT | admin | ✅ | LOW |
| `/payments` | POST | JWT | — | ⚠️ **Any booking_id** | **CRITICAL** |
| `/payments/:id/verify` | JWT | admin | ✅ | LOW |
| `/questions` | GET | No | — | ⚠️ **Leaked to anonymous** | MEDIUM |
| `/questions` | POST | JWT | — | ✅ Sets own student_id | LOW |
| `/questions/:id/answer` | PUT | JWT | — | ⚠️ **Wrong tutor_id comparison** | **HIGH** |
| `/notifications` | GET | JWT | — | ✅ User-filtered | LOW |
| `/notifications/:id/read` | PUT | JWT | — | ✅ User-filtered | LOW |
| `/notifications/read-all` | PUT | JWT | — | ✅ User-filtered | LOW |
| `/admin/stats` | GET | JWT | admin | ✅ | LOW |
| `/admin/tutors/:id/verify` | PUT | JWT | admin | ✅ | LOW |
| `/admin/tutors/:id/restrict` | PUT | JWT | admin | ✅ | LOW |
| `/resources` | GET | JWT | — | ✅ | LOW |
| `/resources` | POST | JWT | admin | ✅ | LOW |
| `/resources/upload-url` | POST | JWT | admin | ⚠️ **No filename sanitization** | MEDIUM |

### Frontend Attack Surface

| Component | Risk | Vector |
|-----------|------|--------|
| Search inputs (TutorList, CourseList) | **HIGH** | Reflected XSS via search params |
| Booking form fields | **MEDIUM** | Stored XSS in notes field |
| Question text field | **MEDIUM** | Stored XSS in Q&A |
| Resource titles/descriptions | **MEDIUM** | Stored XSS if admin account compromised |
| Profile name editing | **MEDIUM** | Stored XSS via full_name |
| Zoom URL link | **HIGH** | Open redirect / phishing |
| Service worker | **MEDIUM** | Cache poisoning |
| Demo mode bypass | **LOW** | `VITE_DEMO_MODE` env var toggle |

---

## [DEPENDENCY_WATCHLIST]

### Critical (Fix Immediately) — ✅ ALL RESOLVED

| Package | Version | Vulnerability | CVSS | Fix |
|---------|---------|---------------|------|-----|
| `brace-expansion` | <1.1.16 | DoS via exponential-time expansion | **HIGH** | 🟢 npm audit fix |
| `fast-uri` | 3.0.0-3.1.3 | Host confusion via literal backslash | **HIGH** | 🟢 npm audit fix |
| `multer` | 1.0.0-2.1.1 | DoS via nested fields / incomplete cleanup | **HIGH** (×2) | 🟢 npm audit fix |
| `@nestjs/platform-express` | ≤11.1.27 | Depends on vulnerable multer | **HIGH** | 🟢 Updated via npm audit fix |

### Security Dependencies — ✅ INSTALLED

| Package | Purpose | Status |
|---------|---------|--------|
| `helmet` | Security headers (CSP, HSTS, X-Frame-Options) | 🟢 Installed & configured |
| `sanitize-html` | Server-side HTML input sanitization | 🟢 Installed & integrated |
| `dompurify` | Client-side HTML sanitization (defense-in-depth) | 🟢 Installed |
| `class-validator` | DTO validation with decorators | 🟢 Already present |

### Remaining Dependencies to Consider

| Package | Purpose | Priority |
|---------|---------|----------|
| `csurf` or double-submit cookie | CSRF protection | MEDIUM |

---

## [RISK_MATRIX]

| # | Threat | Likelihood | Impact | Risk | STRIDE | Status |
|---|--------|------------|--------|------|--------|--------|
| 1 | Register as admin via client role injection | **Certain** | **Critical** | **CRITICAL** | EoP | 🟢 FIXED — role removed from DTO, forced student |
| 2 | IDOR: Create payment for any booking | **Certain** | **High** | **CRITICAL** | EoP, Tampering | 🟢 FIXED — ownership + duplicate check added |
| 3 | Self-promote to admin via profile update | **High** | **Critical** | **CRITICAL** | EoP | 🟢 FIXED — field whitelist strips role/user_id/id |
| 4 | Backend uses anon key (can't bypass RLS) | **Certain** | **High** | **HIGH** | EoP | 🟢 FIXED — getSupabaseAdmin() with service-role key |
| 5 | No security headers (Helmet) | **Certain** | **Medium** | **HIGH** | Info Disclosure | 🟢 FIXED — Helmet.js with CSP, HSTS, X-Frame-Options |
| 6 | CORS `*` allows data exfiltration | **High** | **High** | **HIGH** | Spoofing, Info Disclosure | 🟢 FIXED — explicit origins only, fail closed |
| 7 | XSS on all unsanitized inputs | **High** | **High** | **HIGH** | Tampering, Info Disclosure | 🟢 FIXED — sanitize-html on all text fields server-side |
| 8 | 4 HIGH npm CVEs unpatched | **High** | **High** | **HIGH** | DoS | 🟢 FIXED — npm audit fix, 0 vulnerabilities |
| 9 | Tutor ID mismatch in bookings filter | **Certain** | **Medium** | **HIGH** | DoS (self) | 🟢 FIXED — joins with tutors table for correct UUID |
| 10 | Question answer tutor_id mismatch | **High** | **Medium** | **HIGH** | EoP | 🟢 FIXED — verifies via tutors table join |
| 11 | No email verification | **High** | **Medium** | **MEDIUM** | Spoofing | 🔴 OPEN — enable in Supabase dashboard |
| 12 | No per-user rate limiting | **Medium** | **Medium** | **MEDIUM** | DoS | 🟢 FIXED — auth endpoints: 3-5 req/5min |
| 13 | No CSRF protection | **Medium** | **Medium** | **MEDIUM** | Tampering | 🔴 OPEN — needs double-submit cookie |
| 14 | File upload lacks validation | **Medium** | **Medium** | **MEDIUM** | DoS, Tampering | 🟢 FIXED — type whitelist, size limit, filename sanitization |
| 15 | Logger swallows errors / no audit trail | **Medium** | **Medium** | **MEDIUM** | Repudiation | 🟢 FIXED — logger.security + logger.audit for all critical actions |
| 16 | Service worker caches sensitive data | **Low** | **Medium** | **MEDIUM** | Info Disclosure | 🟢 FIXED — never caches API/supabase, max 100 entries, cache rotation |
| 17 | Hardcoded Supabase URL in source | **Low** | **Low** | **LOW** | Info Disclosure | 🟡 OPEN — fallback removed, env vars enforced |
| 18 | No age verification (COPPA) | **Low** | **High** | **MEDIUM** | Compliance | 🔴 OPEN — needs parental consent mechanism |

---

## [ORPHANS & PENDING]

| Item | Priority | Status | Notes |
|------|----------|--------|-------|
| **Register role injection fix** | CRITICAL | 🟢 RESOLVED | `RegisterDto` role removed, auth.service forces `student` |
| **Payment IDOR fix** | CRITICAL | 🟢 RESOLVED | `payments.create` verifies `booking.student_id === requester` |
| **Profile role update fix** | CRITICAL | 🟢 RESOLVED | `ALLOWED_PROFILE_FIELDS` whitelist, strips `role`/`user_id`/`id` |
| **Supabase service-role key** | HIGH | 🟢 RESOLVED | `getSupabaseAdmin()` lazy singleton, env validation |
| **Helmet.js integration** | HIGH | 🟢 RESOLVED | `helmet()` with CSP directives in `main.ts` |
| **CORS lockdown** | HIGH | 🟢 RESOLVED | Explicit `CORS_ORIGIN` env, fail-closed if unset |
| **XSS sanitization** | HIGH | 🟢 RESOLVED | `sanitize-html` on all text fields: courses, resources, tutors, questions, profiles |
| **npm audit fix** | HIGH | 🟢 RESOLVED | 0 vulnerabilities — brace-expansion, fast-uri, multer patched |
| **Booking tutor_id fix** | HIGH | 🟢 RESOLVED | Joins with `tutors` table to resolve `user_id` → `tutors.id` |
| **Question answer ownership** | HIGH | 🟢 RESOLVED | Validates via tutors table join, enforces ownership |
| **Global exception filter** | HIGH | 🟢 RESOLVED | `HttpExceptionFilter` masks DB errors, removes stack traces |
| **Auth rate limiting** | MEDIUM | 🟢 RESOLVED | Register: 3/5min, Login: 5/5min |
| **File upload validation** | MEDIUM | 🟢 RESOLVED | MIME whitelist, extension blacklist, 100MB limit, filename sanitization |
| **Audit logging** | MEDIUM | 🟢 RESOLVED | `logger.audit()` + `logger.security()` for auth, payments, bookings, admin |
| **Service worker hardening** | MEDIUM | 🟢 RESOLVED | Never caches API/supabase, max 100 entries, cache versioning |
| **Search query sanitization** | MEDIUM | 🟢 RESOLVED | `sanitizeSearchQuery()` escapes Supabase ILIKE wildcards |
| **Email verification** | MEDIUM | 🔴 OPEN | Enable in Supabase dashboard — requires manual config |
| **CSRF protection** | MEDIUM | 🔴 OPEN | Double-submit cookie pattern needed for state-changing endpoints |
| **Age gate / parental consent** | MEDIUM | 🔴 OPEN | Required if minors use platform |
| **Cookie-based sessions** | LOW | 🔴 OPEN | Consider HttpOnly cookie for JWT instead of JS memory |

---

## [REMEDIATION_PLAN]

### Phase 1 — CRITICAL (Block Launch) — ✅ COMPLETE

1. ✅ **Fix registration role injection** — `role` removed from `RegisterDto`, forced `student` server-side
2. ✅ **Fix payment IDOR** — `booking.student_id === requesterId` check + duplicate payment check + cancelled booking check
3. ✅ **Fix profile role escalation** — `ALLOWED_PROFILE_FIELDS` whitelist, strips `role`/`user_id`/`id`
4. ✅ **Supabase service-role key** — `getSupabaseAdmin()` lazy singleton with env validation

### Phase 2 — HIGH (Fix Before Launch) — ✅ COMPLETE

5. ✅ **npm audit fix** — 0 vulnerabilities (brace-expansion, fast-uri, multer patched)
6. ✅ **Helmet.js** — CSP, HSTS, X-Frame-Options, crossOriginResourcePolicy
7. ✅ **CORS lockdown** — explicit `CORS_ORIGIN` env, fail-closed if unset
8. ✅ **XSS sanitization** — `sanitize-html` on all text inputs (courses, resources, tutors, questions, profiles)
9. ✅ **Fix booking tutor_id** — joins with `tutors` table for correct UUID mapping
10. ✅ **Fix question answer ownership** — verifies via tutors table join

### Phase 3 — MEDIUM (Fix Within Sprint) — PARTIALLY COMPLETE

11. ✅ **Per-route rate limiting** — auth endpoints throttled (register: 3/5min, login: 5/5min)
12. ✅ **File upload validation** — MIME whitelist, extension blacklist, 100MB limit, filename sanitization
13. ✅ **Global exception filter** — `HttpExceptionFilter` masks DB errors, removes stack traces
14. ✅ **Structured audit logging** — `logger.audit()` + `logger.security()` for auth, payments, bookings, admin actions
15. ✅ **Search query sanitization** — `sanitizeSearchQuery()` escapes ILIKE wildcards
16. ✅ **Service worker hardening** — never caches API/supabase, max 100 entries, cache versioning
17. 🔴 **CSRF protection** — double-submit cookie pattern (requires client-side token management)
18. 🔴 **Email verification** — enable in Supabase dashboard (manual config required)
19. 🔴 **Age gate / parental consent** — product decision needed

---

## [COMPLIANCE_NOTES]

| Regulation | Applicability | Current Status | Action Needed |
|------------|---------------|----------------|---------------|
| **GDPR** | EU users (if any) | ⚠️ No data deletion endpoint | Add `DELETE /users/profile` (right to erasure) |
| **COPPA** | Minors using platform | ⚠️ No age gate | Add age verification + parental consent flow |
| **PCI-DSS** | Payment card data | ⚠️ Mock payments only | When real payments: never store card numbers, use Chargily tokenization |
| **Algerian Data Protection** | All Algerian users | ⚠️ No privacy policy link | Add privacy policy, data processing disclosure |
