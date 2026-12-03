# SCHEMA_MAP — Teach Me Platform Database

**Last updated:** 2026-07-08
**PostgreSQL version:** 15.x (Supabase)
**Designer:** Staff Database Engineer review

---

## [ERD]

```
┌────────────────┐          ┌──────────────────┐
│  auth.users    │1────────1│  user_settings   │
│  (Supabase)    │          └──────────────────┘
└───────┬────────┘
        │1
   ┌────┴───────┐              ┌──────────────────┐
   │  profiles  │              │  notifications   │
   └────┬───────┘              │ * user_id → auth │
        │1                     └──────────────────┘
   ┌────┴───────┐1─────────M┌──────────────────┐
   │   tutors   │───────────│   schedules      │
   │*is_verified│           └──────────────────┘
   └────┬───────┘
        │1
   ┌────┴────────┐1────M┌──────────────────┐
   │   courses   │──────│ course_sections  │
   │*max_students│      └─────────┬────────┘
   │*is_published│               │1
   └────┬────────┘               │
        │1                      M│
        │              ┌─────────┴──────────┐
        │M             │  course_materials  │
        │              └────────────────────┘
        │
   ┌────┴────────┐1───M┌──────────────────┐
   │  bookings   │     │  course_questions │
   │*student_id  │     │ * course_id FK    │
   │*tutor_id    │     │ * student_id FK   │
   │*course_id?  │     └──────────────────┘
   └────┬────────┘
        │1
   ┌────┴────────┐1──1┌──────────────────┐      ┌──────────────────┐
   │  payments   │    │     reviews      │      │  certificates    │
   │*booking_id  │    │ * booking_id UQ  │      │ * booking_id UQ  │
   │  UNIQUE     │    │ * rating 1-5     │      └──────────────────┘
   └─────────────┘    └──────────────────┘

┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐
│   questions      │  │ wishlist_items   │  │   resources      │
│ (tutor-only Q&A) │  │ UNIQUE(stu,crs)  │  │ (admin-curated)  │
└──────────────────┘  └──────────────────┘  └──────────────────┘

┌──────────────────┐
│      logs        │
│ (async logger)   │
└──────────────────┘
```

### Legend
```
1──1  One-to-One
1──M  One-to-Many
?     Nullable FK
UQ    UNIQUE constraint
```

---

## [TABLE_DEFINITIONS]

### ENUM Types
```sql
user_role       : 'student' | 'teacher' | 'admin'
booking_status  : 'pending' | 'confirmed' | 'cancelled' | 'completed'
payment_method  : 'ccp' | 'baridimob' | 'chargily'
payment_status  : 'pending' | 'approved' | 'rejected'
notify_type     : 'booking' | 'payment' | 'course' | 'system' | 'general'
material_type   : 'pdf' | 'video' | 'audio' | 'document' | 'link' | 'image'
resource_type   : 'book' | 'pdf' | 'audio' | 'video' | 'document' | 'other'  (existing)
```

### Existing Tables (upgraded)

#### `profiles` — extends auth.users with role & metadata
| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID | PK DEFAULT gen_random_uuid() |
| user_id | UUID | **UNIQUE** NOT NULL → auth.users(id) ON DELETE CASCADE |
| full_name | TEXT | NOT NULL |
| role | user_role | NOT NULL DEFAULT 'student' |
| avatar_url | TEXT | — |
| phone | TEXT | — |
| bio | TEXT | — |
| language | TEXT | DEFAULT 'fr' |
| created_at | TIMESTAMPTZ | NOT NULL DEFAULT now() |
| updated_at | TIMESTAMPTZ | NOT NULL DEFAULT now() |

#### `tutors` — teacher profiles (1:1 with profiles)
| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID | PK DEFAULT gen_random_uuid() |
| user_id | UUID | **UNIQUE** NOT NULL → profiles(user_id) ON DELETE CASCADE |
| name | TEXT | NOT NULL |
| name_ar | TEXT | NOT NULL DEFAULT '' |
| bio | TEXT | NOT NULL DEFAULT '' |
| bio_ar | TEXT | NOT NULL DEFAULT '' |
| subjects | TEXT[] | NOT NULL DEFAULT '{}' |
| hourly_rate | NUMERIC(10,2) | NOT NULL DEFAULT 0 |
| rating | REAL | NOT NULL DEFAULT 0 |
| review_count | INT | NOT NULL DEFAULT 0 |
| experience_years | INT | NOT NULL DEFAULT 0 |
| languages | TEXT[] | NOT NULL DEFAULT '{}' |
| avatar_url | TEXT | — |
| video_url | TEXT | — |
| is_online | BOOLEAN | NOT NULL DEFAULT false |
| is_verified | BOOLEAN | NOT NULL DEFAULT false |
| featured | BOOLEAN | NOT NULL DEFAULT false |
| category | TEXT | NOT NULL DEFAULT '' |
| created_at | TIMESTAMPTZ | NOT NULL DEFAULT now() |
| updated_at | TIMESTAMPTZ | NOT NULL DEFAULT now() |

#### `schedules` — weekly availability per tutor
| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID | PK DEFAULT gen_random_uuid() |
| tutor_id | UUID | NOT NULL → tutors(id) ON DELETE CASCADE |
| day_of_week | SMALLINT | NOT NULL CHECK (0..6) |
| start_time | TIME | NOT NULL |
| end_time | TIME | NOT NULL |
| is_available | BOOLEAN | NOT NULL DEFAULT true |
| created_at | TIMESTAMPTZ | NOT NULL DEFAULT now() |

#### `courses` — group sessions created by tutors
| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID | PK DEFAULT gen_random_uuid() |
| tutor_id | UUID | NOT NULL → tutors(id) ON DELETE RESTRICT |
| title | TEXT | NOT NULL |
| title_ar | TEXT | NOT NULL DEFAULT '' |
| description | TEXT | NOT NULL DEFAULT '' |
| description_ar | TEXT | NOT NULL DEFAULT '' |
| category | TEXT | NOT NULL DEFAULT 'school' |
| max_students | SMALLINT | NOT NULL DEFAULT 20 |
| price | NUMERIC(10,2) | NOT NULL DEFAULT 0 |
| zoom_url | TEXT | NOT NULL DEFAULT '' |
| is_published | BOOLEAN | NOT NULL DEFAULT false |
| seats_left | INT | NOT NULL DEFAULT 20 *(deprecated — computed from bookings)* |
| created_at | TIMESTAMPTZ | NOT NULL DEFAULT now() |
| updated_at | TIMESTAMPTZ | NOT NULL DEFAULT now() |

#### `bookings` — student bookings for courses or tutor sessions
| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID | PK DEFAULT gen_random_uuid() |
| student_id | UUID | NOT NULL → auth.users(id) ON DELETE CASCADE |
| tutor_id | UUID | NOT NULL → tutors(id) ON DELETE RESTRICT |
| course_id | UUID | → courses(id) ON DELETE SET NULL |
| date | DATE | NOT NULL |
| start_time | TIME | NOT NULL |
| duration_minutes | SMALLINT | NOT NULL DEFAULT 60 |
| status | booking_status | NOT NULL DEFAULT 'pending' |
| total_price | NUMERIC(10,2) | NOT NULL DEFAULT 0 |
| notes | TEXT | — |
| zoom_url | TEXT | — |
| resource_id | UUID | → resources(id) ON DELETE SET NULL (existing) |
| completed_at | TIMESTAMPTZ | — |
| created_at | TIMESTAMPTZ | NOT NULL DEFAULT now() |
| updated_at | TIMESTAMPTZ | NOT NULL DEFAULT now() |

#### `payments` — 1:1 with bookings
| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID | PK DEFAULT gen_random_uuid() |
| booking_id | UUID | **UNIQUE** NOT NULL → bookings(id) ON DELETE CASCADE |
| student_id | UUID | NOT NULL → auth.users(id) ON DELETE CASCADE |
| amount | NUMERIC(10,2) | NOT NULL |
| method | payment_method | NOT NULL |
| transaction_id | TEXT | — |
| receipt_url | TEXT | — |
| status | payment_status | NOT NULL DEFAULT 'pending' |
| created_at | TIMESTAMPTZ | NOT NULL DEFAULT now() |
| updated_at | TIMESTAMPTZ | NOT NULL DEFAULT now() |

### New Tables

#### `course_sections` — ordered syllabus within a course
| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID | PK DEFAULT gen_random_uuid() |
| course_id | UUID | NOT NULL → courses(id) ON DELETE CASCADE |
| title | TEXT | NOT NULL |
| title_ar | TEXT | NOT NULL DEFAULT '' |
| sort_order | SMALLINT | NOT NULL DEFAULT 0 |
| created_at | TIMESTAMPTZ | NOT NULL DEFAULT now() |

#### `course_materials` — learning materials within a section
| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID | PK DEFAULT gen_random_uuid() |
| section_id | UUID | NOT NULL → course_sections(id) ON DELETE CASCADE |
| title | TEXT | NOT NULL |
| type | material_type | NOT NULL |
| storage_path | TEXT | NOT NULL |
| file_url | TEXT | — |
| duration_minutes | SMALLINT | — |
| sort_order | SMALLINT | NOT NULL DEFAULT 0 |
| is_free_preview | BOOLEAN | NOT NULL DEFAULT false |
| created_at | TIMESTAMPTZ | NOT NULL DEFAULT now() |

#### `course_questions` — course-specific Q&A
| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID | PK DEFAULT gen_random_uuid() |
| course_id | UUID | NOT NULL → courses(id) ON DELETE CASCADE |
| student_id | UUID | NOT NULL → auth.users(id) ON DELETE CASCADE |
| question | TEXT | NOT NULL |
| answer | TEXT | — |
| is_answered | BOOLEAN | NOT NULL DEFAULT false |
| created_at | TIMESTAMPTZ | NOT NULL DEFAULT now() |
| answered_at | TIMESTAMPTZ | — |

#### `reviews` — 1:1 with completed bookings
| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID | PK DEFAULT gen_random_uuid() |
| booking_id | UUID | **UNIQUE** NOT NULL → bookings(id) ON DELETE CASCADE |
| student_id | UUID | NOT NULL → auth.users(id) ON DELETE CASCADE |
| tutor_id | UUID | NOT NULL → tutors(id) ON DELETE CASCADE |
| course_id | UUID | → courses(id) ON DELETE SET NULL |
| rating | SMALLINT | NOT NULL CHECK (rating >= 1 AND rating <= 5) |
| comment | TEXT | — |
| created_at | TIMESTAMPTZ | NOT NULL DEFAULT now() |

#### `wishlist_items` — saved courses per student
| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID | PK DEFAULT gen_random_uuid() |
| student_id | UUID | NOT NULL → auth.users(id) ON DELETE CASCADE |
| course_id | UUID | NOT NULL → courses(id) ON DELETE CASCADE |
| created_at | TIMESTAMPTZ | NOT NULL DEFAULT now() |
| | | **UNIQUE** (student_id, course_id) |

#### `user_settings` — 1:1 with auth.users
| Column | Type | Constraints |
|--------|------|-------------|
| user_id | UUID | PK → auth.users(id) ON DELETE CASCADE |
| language | TEXT | NOT NULL DEFAULT 'fr' CHECK (language IN ('ar','fr','en')) |
| notifications_enabled | BOOLEAN | NOT NULL DEFAULT true |
| dark_mode | BOOLEAN | NOT NULL DEFAULT false |
| updated_at | TIMESTAMPTZ | NOT NULL DEFAULT now() |

#### `certificates` — 1:1 with completed bookings
| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID | PK DEFAULT gen_random_uuid() |
| booking_id | UUID | **UNIQUE** NOT NULL → bookings(id) ON DELETE CASCADE |
| student_id | UUID | NOT NULL → auth.users(id) ON DELETE CASCADE |
| course_id | UUID | → courses(id) ON DELETE SET NULL |
| certificate_url | TEXT | NOT NULL |
| issued_at | TIMESTAMPTZ | NOT NULL DEFAULT now() |

### Unchanged Tables
- `resources` (from 004) — admin-curated learning materials
- `questions` — tutor-only Q&A (unchanged schema)
- `notifications` — user notification feed (unchanged schema)
- `logs` — async logger (unchanged schema)

---

## [RLS_POLICIES]

Default-deny on all tables. Explicit allow rules:

| Table | Role | Op | Condition |
|-------|------|----|-----------|
| **profiles** | own | SELECT | `auth.uid() = user_id` |
| | own | UPDATE | `auth.uid() = user_id` |
| | admin | SELECT/UPDATE/INSERT | `auth.jwt()->>'role' = 'admin'` |
| **tutors** | anon | SELECT | `is_verified = true` |
| | own | INSERT/UPDATE | `auth.uid() = user_id` |
| | admin | ALL | `auth.jwt()->>'role' = 'admin'` |
| **schedules** | anon | SELECT | `true` |
| | own | ALL | `auth.uid() = (SELECT user_id FROM tutors WHERE id = tutor_id)` |
| | admin | ALL | `auth.jwt()->>'role' = 'admin'` |
| **courses** | anon | SELECT | `is_published = true` |
| | admin | ALL | `auth.jwt()->>'role' = 'admin'` |
| **course_sections** | anon | SELECT | course is published |
| | admin | ALL | `auth.jwt()->>'role' = 'admin'` |
| **course_materials** | anon | SELECT | `is_free_preview = true` OR student has confirmed booking |
| | admin | ALL | `auth.jwt()->>'role' = 'admin'` |
| **bookings** | student | SELECT/INSERT | own (`student_id`) |
| | tutor | SELECT | assigned |
| | admin | SELECT/UPDATE | `auth.jwt()->>'role' = 'admin'` |
| **payments** | student | SELECT/INSERT | own |
| | admin | SELECT/UPDATE | `auth.jwt()->>'role' = 'admin'` |
| **questions** | student | SELECT/INSERT | own |
| | tutor | SELECT/UPDATE | assigned |
| **course_questions** | student | SELECT/INSERT | own |
| | tutor | SELECT/UPDATE | course's tutor |
| | admin | ALL | `auth.jwt()->>'role' = 'admin'` |
| **reviews** | anon | SELECT | `true` (public) |
| | student | INSERT | own completed booking |
| | student | UPDATE | own, within 24h |
| **wishlist_items** | student | SELECT/INSERT/DELETE | own |
| **notifications** | own | SELECT/UPDATE | `auth.uid() = user_id` |
| **user_settings** | own | SELECT/INSERT/UPDATE | `auth.uid() = user_id` |
| **certificates** | own | SELECT | `auth.uid() = student_id` |
| | admin | ALL | `auth.jwt()->>'role' = 'admin'` |
| **resources** | anon | SELECT | `is_active = true` |
| | admin | ALL | `auth.jwt()->>'role' = 'admin'` |

---

## [INDEX_RATIONALE]

| Index | Table | Columns | Why |
|-------|-------|---------|-----|
| idx_profiles_user_id | profiles | user_id UNIQUE | FK lookup + 1:1 enforcement |
| idx_profiles_role | profiles | role | Admin list filtering |
| idx_tutors_user_id | tutors | user_id UNIQUE | FK lookup + 1:1 |
| idx_tutors_category_verified | tutors | category, is_verified | Browse filter covering both WHERE clauses |
| idx_tutors_rating | tutors | rating DESC | Sort by highest-rated |
| idx_schedules_tutor | schedules | tutor_id | FK lookup |
| idx_schedules_day | schedules | tutor_id, day_of_week | "Show slots for tutor X on Monday" |
| idx_courses_tutor | courses | tutor_id | FK lookup |
| idx_courses_published_category | courses | is_published, category, created_at DESC | Browse: published + category filter + sort by newest |
| idx_courses_search | courses | title GIN trgm | ILIKE text search |
| idx_cs_course_order | course_sections | course_id, sort_order | Ordered syllabus fetch |
| idx_cm_section | course_materials | section_id, sort_order | Ordered materials fetch |
| idx_bookings_student | bookings | student_id, status | My bookings filtered by status |
| idx_bookings_tutor | bookings | tutor_id, status | Tutor's bookings filtered by status |
| idx_bookings_course | bookings | course_id, status | Enrollment count (replaces seats_left) |
| idx_bookings_date | bookings | tutor_id, date | Daily schedule view |
| idx_payments_booking | payments | booking_id UNIQUE | 1:1 lookup |
| idx_payments_status | payments | status | Admin pending-payments filter |
| idx_q_tutor | questions | tutor_id, is_answered | Unanswered questions list |
| idx_q_student | questions | student_id | My questions |
| idx_cq_course | course_questions | course_id, is_answered | Unanswered course questions |
| idx_cq_student | course_questions | student_id | Student's course questions |
| idx_reviews_tutor | reviews | tutor_id, created_at DESC | Recent reviews for tutor card |
| idx_reviews_course | reviews | course_id | Reviews per course |
| idx_reviews_booking | reviews | booking_id UNIQUE | 1:1 lookup |
| idx_wishlist_student | wishlist_items | student_id | My wishlist |
| idx_notifications_user | notifications | user_id, created_at DESC | Feed ordered by newest |
| idx_notifications_unread | notifications | user_id, read | Unread badge count |
| idx_cert_booking | certificates | booking_id UNIQUE | 1:1 lookup |
| idx_cert_student | certificates | student_id | My certificates |

---

## [MIGRATION_LOG]

| # | File | Description | Status |
|---|------|-------------|--------|
| 001 | `001_schema.sql` | Initial tables: profiles, tutors, schedules, courses, bookings, payments, questions, notifications, logs + indexes | ✅ Applied |
| 002 | `002_rls_policies.sql` | RLS policies for all initial tables | ✅ Applied |
| 003 | `003_seed.sql` | Demo seed data (profiles, tutors, schedules, courses, notifications) | ✅ Applied |
| 004 | `004_resources.sql` | resource_type ENUM, resources table, ALTER bookings ADD resource_id, RLS | ✅ Applied |
| 005 | `005_schema_enrichment.sql` | ENUMs (user_role, booking_status, payment_method, payment_status, notify_type, material_type), ALTER existing tables (add columns), CREATE new tables (course_sections, course_materials, course_questions, reviews, wishlist_items, user_settings, certificates), indexes | ⏳ Pending |
| 006 | `006_rls_policies_v2.sql` | Drop obsolete policies, create comprehensive RLS covering all tables | ⏳ Pending |
| 007 | `007_seed_update.sql` | Update seed data for new tables | ⏳ Pending |

---

## [ORPHANS & PENDING]

| Item | Priority | Status | Notes |
|------|----------|--------|-------|
| **tutors.user_id FK → profiles** | HIGH | ⏳ Pending | Currently points to auth.users directly; needs migration |
| **payments.booking_id UNIQUE** | HIGH | ⏳ Pending | Enforce 1:1 at DB level; deduplicate existing data first |
| **courses.seats_left deprecation** | LOW | ⏳ Pending | Column kept for backward compat; compute from booking count |
| **Updated_at triggers** | MEDIUM | ⏳ Pending | Auto-update `updated_at` on row change (trigger function) |
| **Review→rating sync trigger** | MEDIUM | ⏳ Pending | Auto-update tutors.rating + review_count on review INSERT/UPDATE/DELETE |
| **Certificate auto-generation** | LOW | ⏳ Pending | Supabase Edge Function + Storage on booking completion |
| **Full-text search for courses** | LOW | ⏳ Pending | Replace ILIKE with `tsvector` for better Arabic/FR support |
| **Notifications auto-insert** | MEDIUM | ⏳ Pending | DB trigger on bookings/payments to auto-create notification rows |
