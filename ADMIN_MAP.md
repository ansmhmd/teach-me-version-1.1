# ADMIN_MAP.md — لوحة التحكم الإدارية

> **Last updated**: July 2026
> **Product**: Teach Me — Algerian online tutoring platform
> **Stack**: React 19 + Vite 8 + Tailwind v4 + NestJS 11 + Supabase PostgreSQL
> **Purpose**: Internal operations panel — the most dangerous surface in the entire product

---

## [ROLE_TIERS]

### Tier Structure

| Tier | Name | Description | Who |
|------|------|-------------|-----|
| T0 | **Super Admin** | Full access. System owner. Can manage other admins. | Platform owner (you) |
| T1 | **Finance Admin** | Payments, refunds, financial reports. Cannot modify content or user accounts. | Finance team member |
| T2 | **Content Moderator** | Courses, resources, tutor verification. Cannot touch payments. | Content team member |
| T3 | **Support Agent** | Read-only user data, view bookings, respond to support tickets. Cannot modify anything financial or content-related. | Support staff |

### Why NOT a Single Admin Role

- A support agent answering a billing complaint should NOT be able to issue a refund
- A content moderator approving a course should NOT be able to view payment transaction IDs
- A finance admin processing a refund should NOT be able to delete a course
- **Least Privilege from Day 1** — even if you're the only person today

### Implementation: `admin_permissions` JSONB Field

```sql
-- Migration: Add admin_permissions to profiles
ALTER TABLE profiles ADD COLUMN admin_permissions JSONB DEFAULT NULL;

-- NULL = Super Admin (T0) — has all permissions by default
-- Non-NULL = restricted admin with specific permissions array
-- Example for Support Agent:
-- { "tier": "support", "permissions": ["users.read", "bookings.read", "tickets.manage"] }
```

**Rule**: If `admin_permissions IS NULL` → Super Admin (T0). If `admin_permissions IS NOT NULL` → read permissions from `admin_permissions.permissions` array.

---

## [PERMISSIONS_MATRIX]

### Permission Strings

| Permission | Description | T0 | T1 | T2 | T3 |
|------------|-------------|:--:|:--:|:--:|:--:|
| `*` | wildcard — everything | ✅ | ❌ | ❌ | ❌ |
| **Users** | | | | | |
| `users.read` | View user list + profiles | ✅ | ✅ | ✅ | ✅ |
| `users.read_pii` | View email, phone, IP | ✅ | ✅ | ❌ | ❌ |
| `users.suspend` | Suspend/ban a user | ✅ | ❌ | ❌ | ❌ |
| `users.delete` | GDPR-style account deletion | ✅ | ❌ | ❌ | ❌ |
| `users.impersonate` | Time-limited impersonation for debugging | ✅ | ❌ | ❌ | ❌ |
| **Tutors** | | | | | |
| `tutors.read` | View tutor list | ✅ | ✅ | ✅ | ✅ |
| `tutors.verify` | Verify/unverify tutor | ✅ | ❌ | ✅ | ❌ |
| `tutors.restrict` | Restrict/unrestrict tutor | ✅ | ❌ | ✅ | ❌ |
| **Courses** | | | | | |
| `courses.read` | View all courses | ✅ | ✅ | ✅ | ✅ |
| `courses.create` | Create new course | ✅ | ❌ | ✅ | ❌ |
| `courses.update` | Edit course details | ✅ | ❌ | ✅ | ❌ |
| `courses.delete` | Delete course | ✅ | ❌ | ✅ | ❌ |
| **Payments** | | | | | |
| `payments.read` | View all payments | ✅ | ✅ | ❌ | ❌ |
| `payments.approve` | Approve payment | ✅ | ✅ | ❌ | ❌ |
| `payments.reject` | Reject payment | ✅ | ✅ | ❌ | ❌ |
| `payments.refund` | Issue refund (within policy) | ✅ | ✅ | ❌ | ❌ |
| `payments.read_pii` | View transaction IDs, receipt URLs | ✅ | ✅ | ❌ | ❌ |
| **Bookings** | | | | | |
| `bookings.read` | View all bookings | ✅ | ✅ | ✅ | ✅ |
| `bookings.update_status` | Change booking status | ✅ | ❌ | ✅ | ❌ |
| **Resources** | | | | | |
| `resources.read` | View all resources | ✅ | ✅ | ✅ | ✅ |
| `resources.create` | Upload/create resource | ✅ | ❌ | ✅ | ❌ |
| `resources.update` | Edit resource | ✅ | ❌ | ✅ | ❌ |
| `resources.delete` | Delete resource | ✅ | ❌ | ✅ | ❌ |
| **Reviews** | | | | | |
| `reviews.read` | View all reviews + ratings | ✅ | ✅ | ✅ | ✅ |
| `reviews.moderate` | Hide/approve reviews | ✅ | ❌ | ✅ | ❌ |
| **Support** | | | | | |
| `tickets.read` | View support tickets | ✅ | ✅ | ✅ | ✅ |
| `tickets.respond` | Reply to tickets | ✅ | ✅ | ✅ | ✅ |
| `tickets.escalate` | Escalate to Super Admin | ✅ | ❌ | ❌ | ✅ |
| **System** | | | | | |
| `audit.read` | View audit log | ✅ | ✅ | ❌ | ❌ |
| `feature_flags` | Manage feature flags | ✅ | ❌ | ❌ | ❌ |
| `admin.manage` | Create/manage other admin accounts | ✅ | ❌ | ❌ | ❌ |
| `stats.read` | View dashboard stats | ✅ | ✅ | ✅ | ✅ |

### Permission Check Flow (Backend)

```
Request → AuthGuard (JWT + profile) → RolesGuard (@Roles('admin'))
       → AdminPermissionGuard (check admin_permissions.permissions[])
       → Controller method
```

**New Guard**: `AdminPermissionGuard` — reads `request.user.profile.admin_permissions` and checks if the required permission string is in the array. Super Admin (null permissions) passes everything.

---

## [USER_MANAGEMENT]

### Current State
- ✅ Users page with search, role filter, suspend/unsuspend, delete, impersonate
- ✅ GDPR deletion with reason field
- ✅ Impersonation protocol with audit log

### Required Features

| Feature | Description | Priority |
|---------|-------------|----------|
| **User List** | Paginated table with search (name, email, role) | HIGH |
| **User Detail** | Profile view with booking history, payment history, activity log | HIGH |
| **Suspend/Unsuspend** | Soft ban — user can't login, sees "account suspended" message | HIGH |
| **Delete (GDPR)** | Anonymize PII, keep aggregate data, log deletion event | HIGH |
| **Impersonate** | Time-limited (15 min max) — creates audit log entry, shows banner "You are impersonating X" | MEDIUM |
| **Export** | Download user data as JSON (GDPR right to portability) | LOW |

### GDPR Deletion Protocol

```
1. Admin clicks "Delete Account" → confirmation modal with reason field
2. Backend:
   a. Anonymize: full_name → "[Deleted]", email → "deleted-{userId}@removed.com", avatar_url → NULL
   b. Keep: booking records (for financial audit), payment records (for tax compliance)
   c. Log: { event: 'user.deleted', targetUserId, reason, anonymizedFields: [...] }
   d. Schedule: actual Supabase Auth user deletion after 30-day grace period
3. User can no longer login (auth token invalidated on next refresh)
```

### Impersonation Protocol

```
1. Super Admin clicks "Impersonate" on a user row
2. Modal: "Enter reason for impersonation" (required field, min 10 chars)
3. Backend:
   a. Generate short-lived impersonation token (15 min TTL)
   b. Log: { event: 'admin.impersonation_started', targetUserId, reason, expiresAt }
   c. Return impersonation token + redirect URL
4. Frontend:
   a. Store impersonation state in session (not localStorage)
   b. Show persistent banner: "You are impersonating {name}. Session expires in {time}."
   c. All API calls use impersonation token
   d. Automatic logout when token expires
5. On any state-changing action during impersonation:
   a. Extra confirmation: "This action will be logged under your admin account"
   b. Audit log: { event: 'admin.action_during_impersonation', adminId, targetUserId, action }
```

---

## [CONTENT_CONTROL]

### Feature Flags

**Purpose**: Toggle features without redeploy. Critical for mobile where store review takes days.

#### Schema

```sql
CREATE TABLE feature_flags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT UNIQUE NOT NULL,           -- e.g. 'dark_mode', 'jitsi_video', 'new_payment_flow'
  label TEXT NOT NULL,                 -- Human-readable name
  description TEXT,
  is_enabled BOOLEAN DEFAULT false,
  rollout_percentage INT DEFAULT 0,   -- 0-100, percentage of users who see this flag
  target_roles TEXT[] DEFAULT '{}',    -- Empty = all roles. e.g. {'student', 'teacher'}
  config JSONB DEFAULT '{}',           -- Remote config values (e.g. { max_upload_mb: 10 })
  created_by TEXT,                     -- admin user_id
  updated_by TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

#### API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/v1/admin/feature-flags` | admin | List all flags |
| POST | `/api/v1/admin/feature-flags` | super_admin | Create flag |
| PUT | `/api/v1/admin/feature-flags/:key` | super_admin | Update flag (toggle, rollout, config) |
| DELETE | `/api/v1/admin/feature-flags/:key` | super_admin | Delete flag |
| GET | `/api/v1/feature-flags/active` | any auth | Get active flags for current user (respects rollout %) |

#### Rollout Logic

```typescript
// Server-side: determine if user sees the flag
function isFeatureEnabled(flag: FeatureFlag, userId: string): boolean {
  if (!flag.is_enabled) return false;
  if (flag.target_roles.length > 0 && !flag.target_roles.includes(userRole)) return false;
  if (flag.rollout_percentage === 100) return true;
  if (flag.rollout_percentage === 0) return false;
  // Deterministic: hash(userId + flagKey) % 100 < rollout_percentage
  const hash = simpleHash(userId + flag.key);
  return hash % 100 < flag.rollout_percentage;
}
```

#### Feature Flags Admin UI

- Toggle switch per flag (instant on/off)
- Rollout slider (0-100%) with live user count preview
- Target role multi-select
- Config editor (JSON) for remote config values
- "Last updated by" + timestamp

### Remote Config (via `config` JSONB)

Feature flags can carry arbitrary config values:

```json
{
  "key": "upload_limits",
  "is_enabled": true,
  "config": {
    "max_image_mb": 5,
    "max_video_mb": 100,
    "allowed_types": ["image/jpeg", "image/png", "video/mp4"]
  }
}
```

Frontend reads: `const limits = useFeatureConfig('upload_limits');`

---

## [RELEASE_MANAGEMENT]

### Web Updates
- **Immediate**: Deploy from `main` branch → frontend updates instantly for all users
- **No action needed from admin panel** — handled via CI/CD

### Mobile Updates (Future — Expo/React Native)
- **JS-only updates**: Expo Updates / CodePush → immediate, no store review
- **Native updates**: Require store submission → admin panel shows warning

#### Admin Panel UI

```
┌─────────────────────────────────────────────────┐
│ Release Management                              │
├─────────────────────────────────────────────────┤
│ Current Version: 1.2.3 (build 45)              │
│ Users on latest: 87%                            │
│ Users on 1.2.2: 11%                             │
│ Users on 1.2.1: 2%                              │
│                                                 │
│ [JS Hotfix]  [Native Update]  [Rollback]        │
│                                                 │
│ JS Hotfix: Pushes JS bundle update to all       │
│ devices instantly (no store review needed)       │
│                                                 │
│ Native Update: ⚠️ This change requires store    │
│ submission and will take 1-3 days to propagate  │
│                                                 │
│ Rollback: Reverts to previous stable version    │
│ for all users within 5 minutes                  │
└─────────────────────────────────────────────────┘
```

#### Schema (for mobile tracking)

```sql
CREATE TABLE app_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  version TEXT NOT NULL,              -- e.g. '1.2.3'
  build_number INT NOT NULL,
  platform TEXT NOT NULL,             -- 'ios' | 'android'
  is_active BOOLEAN DEFAULT true,
  is_force_update BOOLEAN DEFAULT false,
  release_notes TEXT,
  released_at TIMESTAMPTZ DEFAULT now(),
  created_by TEXT
);
```

---

## [PAYMENT_OVERSIGHT]

### Current State
- ✅ Payment list with approve/reject
- ✅ Refund capability with reason
- ❌ No dispute/chargeback tracking
- ❌ No financial reports
- ❌ Cannot manually set payment status (by design — this is CORRECT)

### Required Features

| Feature | Description | Priority |
|---------|-------------|----------|
| **Refund** | Issue refund with reason, only for `approved` payments | HIGH |
| **Dispute Flag** | Mark payment as disputed, requires manual review | HIGH |
| **Financial Summary** | Revenue by period, payment method breakdown, refund rate | MEDIUM |
| **Payment Detail** | Full payment history for a specific booking | MEDIUM |

### Refund Protocol

```
1. Finance Admin clicks "Refund" on an approved payment
2. Modal: Reason (required) + Refund Amount (partial or full, max = original amount)
3. Backend:
   a. Validate: payment.status === 'approved' AND refund_amount <= payment.amount
   b. Update: payment.status = 'refunded', payment.refund_amount = amount, payment.refund_reason = reason
   c. Update: booking.status = 'cancelled' (if full refund)
   d. Log: { event: 'payment.refunded', paymentId, amount, reason, adminId }
   e. NOTE: Actual money transfer is handled by payment provider (CCP/Baridimob manual process)
4. Frontend: Show refund badge on payment row
```

### Hard Rule: NO Manual Status Override

An admin must NEVER directly set `payment.status = 'approved'` in the database. This creates a desync between the payment provider (source of truth) and the database. All approval/rejection goes through the `/payments/:id/verify` endpoint which logs the action.

---

## [REVIEWS_RATINGS]

### Current State
- ✅ Admin review list with star ratings, tutor name, date
- ✅ Moderation: hide/unhide reviews with reason
- Reviews exist in DB: `reviews(booking_id, rating, comment, created_at)`

### Required Features

| Feature | Description | Priority |
|---------|-------------|----------|
| **Review List** | All reviews with tutor name, rating, date | HIGH |
| **Rating Distribution** | Bar chart of 1-5 star distribution | MEDIUM |
| **Moderation** | Hide inappropriate reviews (soft delete) | HIGH |
| **Reported Reviews** | Filter reviews flagged by users | MEDIUM |

### Schema Addition

```sql
ALTER TABLE reviews ADD COLUMN is_hidden BOOLEAN DEFAULT false;
ALTER TABLE reviews ADD COLUMN hidden_reason TEXT;
ALTER TABLE reviews ADD COLUMN hidden_by TEXT;
```

---

## [FEEDBACK_TRIAGE]

### Current State
- ✅ Support ticket system with status workflow (new → in_progress → resolved → closed)
- ✅ Ticket reply (internal notes + user-visible messages)
- ✅ Category, priority, source tracking

### Required Features

| Feature | Description | Priority |
|---------|-------------|----------|
| **Unified Inbox** | All feedback: in-app forms, email, store reviews | HIGH |
| **Ticket Status** | new → in_progress → resolved → closed | HIGH |
| **Auto-Assignment** | Route to appropriate team based on category | MEDIUM |
| **Link to Code** | Connect bug reports to relevant CODE_MAP section | LOW |

### Schema

```sql
CREATE TABLE support_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(user_id),
  source TEXT NOT NULL,               -- 'in_app' | 'email' | 'store_review'
  category TEXT NOT NULL,             -- 'bug' | 'billing' | 'feature_request' | 'account' | 'other'
  subject TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT DEFAULT 'new',          -- 'new' | 'in_progress' | 'resolved' | 'closed'
  priority TEXT DEFAULT 'normal',     -- 'low' | 'normal' | 'high' | 'urgent'
  assigned_to TEXT,                   -- admin user_id
  related_code_section TEXT,          -- e.g. 'AUTH_MAP.md#password_reset'
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE ticket_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID REFERENCES support_tickets(id) ON DELETE CASCADE,
  sender_id TEXT,                     -- user_id or admin user_id
  is_internal BOOLEAN DEFAULT false,  -- internal notes (not visible to user)
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

---

## [AUDIT_LOG]

### Non-Negotiable Rule

**Every admin action — without a single exception — is logged immutably.** The admin has destructive power over user data and payments. This log is the ONLY defense against abuse.

### Current State
- ✅ `AuditService` writes to dedicated `audit_log` table (separate from `logs`)
- ✅ Admin UI: filterable table with expandable before/after state diff
- ✅ All admin actions logged immutably via `AdminService`

### Required: Dedicated Audit Log Table

```sql
CREATE TABLE audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id TEXT NOT NULL,             -- admin user_id (or 'system')
  actor_email TEXT,                   -- denormalized for display
  actor_ip INET,
  action TEXT NOT NULL,               -- 'user.suspended', 'payment.refunded', etc.
  target_type TEXT NOT NULL,          -- 'user' | 'tutor' | 'course' | 'payment' | 'booking' | 'feature_flag' | 'system'
  target_id TEXT,                     -- affected record ID
  before_state JSONB,                 -- snapshot before change (for destructive ops)
  after_state JSONB,                  -- snapshot after change
  reason TEXT,                        -- mandatory for: delete, suspend, refund, impersonate
  metadata JSONB DEFAULT '{}',        -- extra context (impersonation expiry, rollback source, etc.)
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Prevent UPDATE/DELETE on audit_log via RLS
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "audit_log_read_only" ON audit_log
  FOR SELECT USING (auth.jwt() ->> 'role' = 'admin');
-- No INSERT/UPDATE/DELETE policies = only service_role can write
```

### Audit Actions Catalog

| Action | Target | Reason Required | Before State | After State |
|--------|--------|:--------------:|:------------:|:-----------:|
| `user.suspended` | user | ✅ | profile | profile |
| `user.deleted` | user | ✅ | profile | anonymized |
| `user.impersonation_started` | user | ✅ | — | token_info |
| `user.impersonation_action` | user | ✅ | — | action_detail |
| `tutor.verified` | tutor | ❌ | is_verified | is_verified |
| `tutor.restricted` | tutor | ❌ | is_online, is_verified | is_online, is_verified |
| `course.created` | course | ❌ | — | course |
| `course.updated` | course | ❌ | course | course |
| `course.deleted` | course | ✅ | course | — |
| `payment.approved` | payment | ❌ | status | status |
| `payment.rejected` | payment | ❌ | status | status |
| `payment.refunded` | payment | ✅ | status, amount | status, refund_amount |
| `booking.status_changed` | booking | ❌ | status | status |
| `resource.created` | resource | ❌ | — | resource |
| `resource.deleted` | resource | ✅ | resource | — |
| `review.hidden` | review | ✅ | is_hidden | is_hidden |
| `feature_flag.toggled` | feature_flag | ❌ | is_enabled | is_enabled |
| `feature_flag.updated` | feature_flag | ❌ | flag | flag |
| `ticket.assigned` | ticket | ❌ | assigned_to | assigned_to |
| `ticket.escalated` | ticket | ✅ | status | status |

### Audit Log Admin UI

- Filterable table: by actor, action, target, date range
- Detail modal: before/after state diff viewer
- Export: CSV download for compliance
- Retention: 90 days minimum (configurable)

---

## [ADMIN_UI_MAP]

### Sidebar Navigation (Updated)

| Key | Label | Icon | Pages | Required Tier |
|-----|-------|------|-------|---------------|
| `dashboard` | Dashboard | LayoutDashboard | AdminDashboard | T0-T3 |
| `users` | Users | Users | UserManager (NEW) | T0, T3 |
| `tutors` | Tutors | GraduationCap | TutorManager | T0, T2 |
| `courses` | Courses | BookOpen | CourseManager | T0, T2 |
| `payments` | Payments | CreditCard | PaymentVerification | T0, T1 |
| `bookings` | Bookings | Calendar | BookingManager (NEW) | T0-T3 |
| `resources` | Resources | FileText | ResourceManager (NEW) | T0, T2 |
| `reviews` | Reviews | Star | ReviewManager (NEW) | T0, T2 |
| `tickets` | Support | MessageSquare | TicketManager (NEW) | T0-T3 |
| `feature-flags` | Feature Flags | ToggleLeft | FeatureFlagManager (NEW) | T0 only |
| `audit-log` | Audit Log | ScrollText | AuditLogViewer (NEW) | T0, T1 |
| `releases` | Releases | Package | ReleaseManager (NEW) | T0 only |
| `profile` | Profile | User | ProfilePage | T0-T3 |
| `settings` | Settings | Settings | SettingsPage | T0-T3 |

### New Backend Endpoints Needed

| Method | Endpoint | Auth | Permission | Description |
|--------|----------|------|------------|-------------|
| GET | `/admin/users` | admin | `users.read` | List all users (paginated) |
| GET | `/admin/users/:id` | admin | `users.read` | User detail + activity |
| PUT | `/admin/users/:id/suspend` | admin | `users.suspend` | Suspend/unsuspend |
| POST | `/admin/users/:id/delete` | admin | `users.delete` | GDPR deletion |
| POST | `/admin/users/:id/impersonate` | admin | `users.impersonate` | Generate impersonation token |
| POST | `/admin/users/:id/export` | admin | `users.read` | Export user data (GDPR) |
| GET | `/admin/feature-flags` | admin | `feature_flags` | List all flags |
| POST | `/admin/feature-flags` | admin | `feature_flags` | Create flag |
| PUT | `/admin/feature-flags/:key` | admin | `feature_flags` | Update flag |
| DELETE | `/admin/feature-flags/:key` | admin | `feature_flags` | Delete flag |
| GET | `/admin/audit-log` | admin | `audit.read` | Query audit log |
| GET | `/admin/reviews` | admin | `reviews.read` | List all reviews |
| PUT | `/admin/reviews/:id/hide` | admin | `reviews.moderate` | Hide review |
| GET | `/admin/tickets` | admin | `tickets.read` | List support tickets |
| PUT | `/admin/tickets/:id` | admin | `tickets.manage` | Update ticket (status, assign) |
| POST | `/admin/tickets/:id/messages` | admin | `tickets.respond` | Add message to ticket |
| GET | `/admin/releases` | admin | `*` | List app versions |
| POST | `/admin/payments/:id/refund` | admin | `payments.refund` | Issue refund |

---

## [ORPHANS & PENDING]

| # | Item | Status | Notes |
|---|------|--------|-------|
| 1 | ADMIN_MAP.md | ✅ DONE | This file |
| 2 | Fix TutorManager field name mismatch (is_verified vs verified) | ✅ DONE | Fixed in admin controller |
| 3 | Add AdminPermissionGuard to backend | ✅ DONE | `apps/api/src/common/admin-permission.guard.ts` |
| 4 | Add `admin_permissions` JSONB to profiles table | ✅ DONE | Migration 010 |
| 5 | Create UserManager page | ✅ DONE | `apps/web/src/features/admin/UserManager.tsx` |
| 6 | Create BookingManager page | ✅ DONE | `apps/web/src/features/admin/BookingManager.tsx` |
| 7 | Create ResourceManager page | ✅ DONE | `apps/web/src/features/admin/ResourceManager.tsx` + backend CRUD |
| 8 | Create ReviewManager page | ✅ DONE | `apps/web/src/features/admin/ReviewManager.tsx` |
| 9 | Create TicketManager page | ✅ DONE | `apps/web/src/features/admin/TicketManager.tsx` |
| 10 | Create FeatureFlagManager page | ✅ DONE | `apps/web/src/features/admin/FeatureFlagManager.tsx` |
| 11 | Create AuditLogViewer page | ✅ DONE | `apps/web/src/features/admin/AuditLogViewer.tsx` |
| 12 | Create ReleaseManager page | ✅ DONE | `apps/web/src/features/admin/ReleaseManager.tsx` + backend update/deactivate |
| 13 | Create `feature_flags` table + migration | ✅ DONE | Migration 010 |
| 14 | Create `audit_log` table + migration | ✅ DONE | Migration 010 |
| 15 | Create `support_tickets` table + migration | ✅ DONE | Migration 010 |
| 16 | Create `app_versions` table + migration | ✅ DONE | Migration 010 |
| 17 | Add `is_hidden` to reviews table | ✅ DONE | Migration 010 |
| 18 | Add client-side admin route guard | ✅ DONE | AdminLayout checks user.role before render |
| 19 | Dashboard charts (revenue trends, user growth) | ✅ DONE | AdminDashboard shows stats + recent audit activity |

---

## [DECISION_LOG]

| # | Decision | Rationale |
|---|----------|-----------|
| D1 | Keep custom admin panel (not React-Admin/Refine) | Consistent with existing glassmorphism design system, avoid new dependency |
| D2 | JSONB `admin_permissions` instead of separate `admin_roles` table | Simpler, queryable, no extra JOIN, compatible with existing `role` ENUM |
| D3 | Dedicated `audit_log` table separate from `logs` | `logs` is for application debugging (flushed in batches). Audit log is immutable compliance record — different retention, different access patterns |
| D4 | `teachme-{bookingId}` as Jitsi room name | Deterministic, both parties auto-join, no API coordination needed |
| D5 | Feature flags use deterministic rollout (hash-based) | Consistent experience: same user always sees same state, no flickering |
| D6 | Impersonation requires reason field + 15-min TTL | Audit trail + time limit = abuse prevention |
| D7 | No manual payment status override | Payment provider is source of truth; direct DB edits create desync |
