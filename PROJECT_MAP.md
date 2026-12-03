# PROJECT_MAP — Teach Me Platform

## TECH_STACK

| Layer | Technology | Version | Status |
|-------|-----------|---------|--------|
| Frontend | React | 19.2.7 | ✅ Current |
| Build | Vite | 8.1.3 | ✅ Current |
| CSS | TailwindCSS | 4.3.2 | ✅ Current |
| Language | TypeScript | 5.9.3 | ✅ Current |
| Backend | NestJS | 11.1.27 | ✅ Current |
| Database | Supabase (PostgreSQL) | SDK 2.110.1 | ✅ Integrated |
| Auth | Supabase Auth (Google OAuth + Email/Password) | — | ✅ Implemented |
| Icons | lucide-react | 1.23.0 | ✅ Current |
| Payments | CCP / Baridimob / Chargily | — | ✅ Implemented (mock) |
| Validation | class-validator | 0.14.1 | ✅ Pinned |
| Rate Limiting | @nestjs/throttler | 6.4.0 | ✅ Configured |
| Hosting | ❌ Not configured | — | **Missing** |

## SYSTEM_FLOW

```
[Browser] → Vite Dev Server / Build → index.html → main.tsx → App.tsx
                                                               │
                                 ┌──────────────────────────────┼──────────────────────────────┐
                                 ▼                              ▼                              ▼
                          AuthScreen                      App (user)                    Loading Spinner
                      (Google / Email)                         │
                                 │                              │
                           [Supabase Auth]              ┌───────┴───────┐
                                 │                      │               │
                           [Role-based Routing]     [role=admin]   [role=teacher]
                                 │                      │               │
                      ┌──────────┴──────────┐         AdminLayout    TutorLayout
                      ▼                     ▼       (sidebar nav)   (top nav)
               [role=student]          [role=admin]
               StudentLayout           AdminLayout
               (top nav)               (sidebar nav)

Data flow (current):   React ←→ ApiClient (fetch) ←→ NestJS API ←→ Supabase (PostgreSQL + RLS)
Data flow (auth):      Supabase Auth ←→ JWT ←→ AuthGuard ←→ request.user
Data flow (live Q&A):  Student (LiveSession.tsx) → POST /questions → Tutor (SessionRoom.tsx polls/refetches)
Data flow (video):     Jitsi iframe (meet.jit.si) → room teachme-{bookingId} → both parties join via JitsiRoom.tsx
```

### Auth Flow (Current)
```
Google OAuth → Supabase Auth → JWT → api.setToken() → AuthGuard
Email+Password → Supabase Auth → JWT → api.setToken() → AuthGuard
```

## Routes & Navigation

| Route | Page | Description |
|-------|------|-------------|
| / | HomePage | Landing / redirect based on role |
| /students | StudentHome | Browse tutors and courses |
| /tutors | TutorList | Verified tutors listing with search |
| /courses | CourseList | Paginated course listing |
| /bookings | BookingFlow | Create and view bookings |
| /live | LiveSession | Join live session (student) |
| /session | SessionRoom | Tutor session room |
| /payments | PaymentVerification | Payment management |
| /admin/* | Admin pages | Dashboard, tutors, courses, payments |
| /resources | ResourceLibrary | Learning materials |
| profile | ProfilePage | View/edit profile info |
| settings | SettingsPage | Dark mode, lang, notifications, password |

## ARCHITECTURE

```
teachme/
├── apps/
│   ├── api/                              # NestJS 11.1.x
│   │   └── src/
│   │       ├── common/                   # logger.ts, pagination.dto.ts, roles.*
│   │       ├── config/                   # supabase.ts (singleton)
│   │       └── modules/
│   │           ├── auth/                 # register, login, googleAuth + AuthGuard
│   │           ├── users/                # profile CRUD
│   │           ├── tutors/               # tutor profiles + paginated listing
│   │           ├── courses/              # admin CRUD + paginated student listing
│   │           ├── bookings/             # create/list, admin status update
│   │           ├── payments/             # create (student) + verify (admin)
│   │           ├── questions/            # ask (student) + answer (tutor)
│   │           ├── notifications/        # cursor-paginated feed + mark read
│   │           ├── resources/            # admin-curated learning materials
│   │           └── admin/                # stats + tutor verification/restriction
│   │
│   ├── web/                              # React 19 + Vite 8 + TailwindCSS 4
│   │   └── src/
│   │       ├── features/
│   │       │   ├── auth/                 # AuthScreen (Google + Email + Register)
│   │       │   ├── student/              # StudentLayout, StudentHome, TutorList, CourseList, BookingFlow, LiveSession
│   │       │   ├── tutor/                # TutorLayout, TutorDashboard, SessionRoom
│   │       │   ├── admin/                # AdminLayout, AdminDashboard, TutorManager, CourseManager, PaymentVerification
│   │       │   └── payments/             # ReceiptUpload
│   │       ├── shared/
│   │       │   ├── api/                  # ApiClient (fetch + JWT interceptor)
│   │       │   ├── components/           # Button, Input, Card, Badge, Avatar, Modal, Pagination, LoadingSpinner
│   │       │   ├── hooks/                # useAuth, usePagination (offset), useNotifications (poll 30s)
│   │       │   ├── types/                # User, Tutor, Course, Booking, Payment, Question, Notification
│   │       │   └── logger/               # console + localStorage ring buffer
│   │       └── config/                   # Supabase client
│   │
│   └── web-old/                          # Legacy (reference only — not in build)
│       └── (app tech me ne v 1.1/)
│
├── supabase/
│   └── migrations/
│       ├── 001_schema.sql                # Tables: profiles, tutors, schedules, courses, bookings, payments, questions, notifications, logs
│       ├── 002_rls_policies.sql          # Row-level security for all tables
│       ├── 003_seed.sql                  # Demo data
│       └── 004_resources.sql             # Resource library table
│
└── PROJECT_MAP.md
```

### SQL Schema (Supabase Tables)
```
profiles:      id, user_id, full_name, role(admin|teacher|student), avatar_url, created_at
tutors:        id, user_id, name, name_ar, bio, bio_ar, subjects[], hourly_rate, rating, review_count, experience_years, languages[], is_online, response_time, is_verified, category, created_at
schedules:     id, tutor_id, day_of_week, start_time, end_time, is_available, created_at
courses:       id, title, title_ar, description, description_ar, tutor_id, date, time, duration, price, seats_left, zoom_url, category, created_at
bookings:      id, student_id, tutor_id, course_id?, date, start_time, duration_minutes, status(pending|confirmed|cancelled|completed), total_price, notes, created_at
payments:      id, booking_id, student_id, amount, method(ccp|baridimob|chargily), transaction_id, receipt_url, status(pending|approved|rejected), created_at
questions:     id, student_id, tutor_id, subject, question, answer, is_answered, created_at, answered_at
notifications: id, user_id, title, title_ar, message, message_ar, type, read, created_at
logs:          id, level, message, meta JSONB, created_at
resources:     id, title, description, type(book|pdf|audio|video|document|other), category, age_min, age_max, storage_path, file_url, thumbnail_url, is_active, created_by, created_at, updated_at
```

### API Endpoints

| Method | Endpoint | Auth | Role | Description |
|--------|----------|------|------|-------------|
| POST | /api/v1/auth/register | No | — | Register email+password |
| POST | /api/v1/auth/login | No | — | Login email+password |
| POST | /api/v1/auth/google | No | — | Google OAuth token |
| GET | /api/v1/users/profile | JWT | — | Get own profile |
| PUT | /api/v1/users/profile | JWT | — | Update own profile |
| GET | /api/v1/users | JWT | admin | List all users (paginated) |
| GET | /api/v1/tutors | No | — | List verified tutors |
| GET | /api/v1/tutors/:id | No | — | Tutor details + schedules |
| POST | /api/v1/tutors | JWT | — | Create tutor profile |
| PUT | /api/v1/tutors/:id | JWT | — | Update own tutor profile |
| GET | /api/v1/courses | No | — | List courses (paginated) |
| GET | /api/v1/courses/:id | No | — | Course details |
| POST | /api/v1/courses | JWT | admin | Create course |
| PUT | /api/v1/courses/:id | JWT | admin | Update course |
| DELETE | /api/v1/courses/:id | JWT | admin | Delete course |
| GET | /api/v1/bookings | JWT | — | List own bookings (role-filtered) |
| POST | /api/v1/bookings | JWT | — | Create booking |
| PUT | /api/v1/bookings/:id/status | JWT | admin | Update booking status |
| GET | /api/v1/payments | JWT | admin | List all payments |
| POST | /api/v1/payments | JWT | — | Submit payment |
| PUT | /api/v1/payments/:id/verify | JWT | admin | Approve/reject payment |
| GET | /api/v1/questions | No | — | List questions |
| POST | /api/v1/questions | JWT | — | Ask question |
| PUT | /api/v1/questions/:id/answer | JWT | — | Answer (tutor) |
| GET | /api/v1/notifications | JWT | — | List notifications (cursor) |
| PUT | /api/v1/notifications/:id/read | JWT | — | Mark read |
| PUT | /api/v1/notifications/read-all | JWT | — | Mark all read |
| GET | /api/v1/admin/stats | JWT | admin | Dashboard stats |
| PUT | /api/v1/admin/tutors/:id/verify | JWT | admin | Toggle tutor verification |
| PUT | /api/v1/admin/tutors/:id/restrict | JWT | admin | Restrict tutor |
| GET | /api/v1/resources | JWT | — | List resources (active for students) |
| GET | /api/v1/resources/:id | JWT | — | Resource details |
| POST | /api/v1/resources | JWT | admin | Create resource |
| PATCH | /api/v1/resources/:id | JWT | admin | Update resource |
| DELETE | /api/v1/resources/:id | JWT | admin | Soft-delete resource |
| POST | /api/v1/resources/upload-url | JWT | admin | Get signed upload URL |
| PATCH | /api/v1/bookings/:id/resource | JWT | — | Assign resource to booking |

## ORPHANS & PENDING

| Item | Priority | Status | Notes |
|------|----------|--------|-------|
| **Chargily payment gateway** | MEDIUM | ⏳ Mocked | Requires Algerian business registration; guide at `apps/api/CHARGILY.md` |
| **Realtime Q&A (Supabase Realtime)** | LOW | ⏳ Partial | Questions embedded in `LiveSession.tsx` + `SessionRoom.tsx`; full realtime needs WebSocket |
| **Email notifications** | LOW | ❌ Missing | Supabase Auth has built-in email; custom post-MVP |
| **Legacy cleanup** | LOW | ⏳ Pending | `app tech me ne v 1.1/` directory can be archived |
| **Questions page (standalone)** | — | 🗑️ Removed | `QuestionForm.tsx` + `QuestionsList.tsx` deleted; questions now inside LiveSession only |

### Resolved Items (completed in v2.0)
- ✅ Backend (NestJS) — All modules implemented, compiles with 0 errors
- ✅ Supabase RLS policies — 002_rls_policies.sql covers all tables
- ✅ Real auth (Google OAuth + Email) — AuthService + AuthGuard integrated
- ✅ Pagination (offset + cursor) — OffsetPaginationDto for lists, cursor for notifications
- ✅ Rate limiting — @nestjs/throttler (60 req/min default)
- ✅ Error boundaries — Frontend API client throws ApiError, backend has NotFoundException/ForbiddenException
- ✅ Payment integration — CCP/Baridimob flow with admin verification
- ✅ PWA — manifest.json + sw.js + service worker in main.tsx + SVG icons
- ✅ CI/CD — `.github/workflows/deploy.yml` with frontend + backend parallel jobs
- ✅ Production env vars — `.env.example` files for both `apps/api` and `apps/web`
- ✅ Notifications system — Backend + frontend polling (30s) + mark read/all
- ✅ Responsive design — Mobile-first TailwindCSS with responsive breakpoints
- ✅ Input validation — class-validator DTOs on all endpoints, ValidationPipe global
- ✅ Frontend rebuild — apps/web with feature modules (no more monolithic components)
- ✅ Resource library — admin-curated learning materials with Supabase storage integration
- ✅ Database indexes — Created on all frequently queried columns
- ✅ Tutor browsing page — `TutorList.tsx` with search, cards, detail modal, schedules
- ✅ Live Session page — `LiveSession.tsx` for students with embedded Jitsi Meet video + question form
- ✅ Tutor Session Room — `SessionRoom.tsx` with embedded Jitsi Meet video + live question feed
- ✅ Register with role — AuthScreen shows Étudiant/Enseignant selector, sent to API
- ✅ Search feature — text search on courses + tutors with debounced input
- ✅ BookingFlow dropdowns — Tutor/course selects instead of raw ID inputs
- ✅ Mock API `/admin/stats` — Fixed endpoint for AdminDashboard
- ✅ Booking type — Added `zoom_url` for session joining

## MILESTONES (Completed)

### M0: Audit & Cleanup ✅
- Full codebase analysis
- Fixed missing @Req() decorators in 6 controllers
- Created missing resources.service.ts + resources.module.ts
- Verified backend compiles (0 errors)
- Set npm cache to D: drive to avoid C: space issues

### M1: Backend Integration ✅
- All 10 NestJS modules implemented and building
- Global ValidationPipe (transform, whitelist, forbidNonWhitelisted)
- ThrottlerModule (60 req/min)
- AuthGuard + RolesGuard for JWT + role protection
- Pagination utilities (offset + cursor)

### M2: Frontend Complete ✅
- apps/web created: Vite 8 + React 19 + TailwindCSS 4 + TypeScript 5
- 7 feature modules: auth, student, tutor, admin, payments, shared
- Shared UI components: Button, Input, Card, Badge, Avatar, Modal, Pagination, LoadingSpinner
- Hooks: useAuth (Supabase), useNotifications (30s poll), usePagination (offset)
- Frontend compiles with 0 errors

### M3: Security & Design System ✅
- Full STRIDE audit (20 threats remediated)
- Auth hardening (backend-only, honeypot, audit, backoff)
- 9 DB migrations (001-009) with 12 pagination indexes
- Design system standardization (shared glass-style components)
- Admin page migration (shared Button/Badge/Card/Pagination)

### M4: Video Conferencing (Jitsi Meet) ✅
- Installed `@jitsi/react-sdk` for embedded video
- Created `JitsiRoom.tsx` shared component (features/live/)
- Integrated Jitsi into `LiveSession.tsx` (student) and `SessionRoom.tsx` (tutor)
- Deterministic room names: `teachme-{bookingId}` — both parties auto-join same room
- Updated CSP `frameSrc` to allow `meet.jit.si`
- Configurable via `VITE_JITSI_DOMAIN` env var

### M5: Remaining
- [ ] Set production environment variables
- [ ] Configure CI/CD (GitHub Actions)
- [ ] Deploy backend to Railway/Render
- [ ] Deploy frontend to Vercel
- [ ] Test end-to-end with real Supabase instance
- [ ] Remove legacy `app tech me ne v 1.1/` directory

## Platform Gaps (vs Industry Standards)

Features identified on Udemy / دروسكم dz that Teach Me currently lacks:

### High Priority
- **Course Detail page** — dedicated page per course with syllabus, reviews, instructor card, related courses
- **Reviews & Ratings** — students rate courses and tutors post-completion; aggregate ratings visible on cards
- **Student Progress Tracking** — track which courses/bookings completed vs pending; learning history
- **Wishlist / Favorites** — save courses/tutors for later
- **Shopping Cart / Checkout** — multi-item cart, coupon codes, checkout flow
- **Dark Mode** — toggle in settings (UI now exists via SettingsPage, but need full theme support)
- **Language Switcher** — AR/FR/EN (UI toggle added, but no i18n translations yet)

### Medium Priority
- **Q&A per course** — questions tied to specific courses, not just to tutors
- **Course Materials / Resources** — uploaded PDFs, slides, recorded videos per course
- **Certificates** — generate downloadable certificate on course completion
- **Tutor Dashboard** — earnings analytics, review management, student list
- **Student Dashboard** — learning stats, study time, upcoming sessions
- **Notification Preferences** — granular per-type toggle (settings UI exists)

### Low Priority
- **Mobile App** (PWA already covers basic needs, but no native app)
- **Social Login** — Google OAuth exists, but add Facebook/Microsoft
- **Multi-language SEO** — localized URLs, meta tags
- **Referral System** — invite friends, get discounts
- **Live Chat** — direct messaging between student and tutor
- **Payment Receipts** — PDF download of payment receipts

### What We Just Added
- **Profile Page** (`Mon Profil`) — displays user info (name, email, role, avatar, join date, stats), inline editing of name/avatar
- **Settings Page** (`Paramètres`) — dark mode toggle, language selector (AR/FR/EN), notifications toggle, change password form with validation
- **Auth improvements** — `updateProfile()` + `changePassword()` in useAuth hook, mock API endpoints for PUT /users/profile and PUT /auth/password
- **Navigation** — Profile/Settings accessible from dropdown menu (student) and nav bar (tutor/admin)
