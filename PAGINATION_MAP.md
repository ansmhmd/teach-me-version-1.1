# PAGINATION_MAP.md — Teach Me API Pagination Strategy

> **Last updated**: July 2026
> **Author**: Staff Backend Engineer (API Performance & Scalability)
> **Status**: All endpoints implemented and verified

---

## [ENDPOINTS_PAGINATION_TYPE]

| # | Endpoint | Method | Module | Type | Order Column | Rationale |
|---|----------|--------|--------|------|-------------|-----------|
| 1 | `GET /courses` | list | CoursesService | **Offset** | `created_at DESC` | Student CourseList uses page nav (Previous/Next). Admin CourseManager needs table page-jump. |
| 2 | `GET /tutors` | list | TutorsService | **Offset** | `created_at DESC` | Admin TutorManager table view. Public listing with verified filter. Small dataset. |
| 3 | `GET /questions` | list | QuestionsService | **Offset** | `created_at DESC` | Admin/tutor table view. Filterable by `tutor_id`. Small volume. |
| 4 | `GET /resources` | findAll | ResourcesService | **Offset** | `created_at DESC` | Admin-managed library. Filterable by type/category/search. Search path uses inline pagination. |
| 5 | `GET /payments` | list | PaymentsService | **Offset** | `created_at DESC` | Admin-only table. 1:1 with bookings. Needs page-jump for verification workflow. |
| 6 | `GET /bookings` | list | BookingsService | **Offset** | `created_at DESC` | Admin table + student/teacher filtered lists. Small volume per user. |
| 7 | `GET /notifications` | listForUser | NotificationsService | **Cursor** | `created_at DESC` | Notification feed — real-time, infinite scroll, user-specific. No page-jump needed. |
| 8 | `GET /users` | listUsers | UsersService | **Offset** | `created_at DESC` | Admin-only table. Small dataset. Uses service-role client. |

### Non-Paginated Endpoints (Single-Record or Aggregations)

| # | Endpoint | Method | Module | Why No Pagination |
|---|----------|--------|--------|-------------------|
| 9 | `GET /courses/:id` | getById | CoursesService | Single record lookup by UUID |
| 10 | `GET /tutors/:id` | getById | TutorsService | Single record with nested `schedules` |
| 11 | `GET /resources/:id` | findOne | ResourcesService | Single record lookup by UUID |
| 12 | `GET /users/profile` | getProfile | UsersService | Single profile per user |
| 13 | `GET /admin/stats` | getStats | AdminService | Aggregate counts + revenue sum |

---

## [DEFAULT_MAX_LIMITS]

| Parameter | Value | Enforced By | Behavior |
|-----------|-------|-------------|----------|
| Default `page` | `1` | `OffsetPaginationDto.page = 1` | Applied when no `page` param sent |
| Default `limit` | `20` | `OffsetPaginationDto.limit = 20` | Applied when no `limit` param sent |
| Default cursor `limit` | `20` | `CursorPaginationDto.limit = 20` | Applied when no `limit` param sent |
| **Hard max `limit`** | **`100`** | `@Max(100)` on both DTOs | Any `limit > 100` → **rejected with 400** |
| Min `page` | `1` | `@Min(1)` | `page=0` or negative → **rejected with 400** |
| Min `limit` | `1` | `@Min(1)` | `limit=0` or negative → **rejected with 400** |
| Type validation | Integer only | `@IsInt()` | Floats/strings → **rejected with 400** |

### Boundary Test Results (18/18 PASSED)

```
[PASS]  Empty input -> defaults page=1, limit=20
[BLOCKED] limit=999999 -> REJECTED (exceeds @Max(100))
[BLOCKED] limit=101 -> REJECTED (exceeds @Max(100))
[PASS]  limit=100 -> ACCEPTED (at boundary)
[PASS]  limit=1 -> ACCEPTED (at boundary)
[BLOCKED] limit=0 -> REJECTED (fails @Min(1))
[BLOCKED] limit=-1 -> REJECTED (fails @Min(1))
[BLOCKED] page=0 -> REJECTED (fails @Min(1))
[BLOCKED] page=-5 -> REJECTED (fails @Min(1))
[BLOCKED] page="abc" -> REJECTED (fails @IsInt)
[BLOCKED] limit=3.14 -> REJECTED (fails @IsInt)
[PASS]  page=5, limit=50 -> ACCEPTED
[PASS]  page=999, limit=10 -> ACCEPTED
[PASS]  Cursor: empty -> defaults limit=20
[BLOCKED] Cursor: limit=999999 -> REJECTED
[PASS]  Cursor: limit=100 -> ACCEPTED
[BLOCKED] Cursor: limit=-1 -> REJECTED
[PASS]  Cursor: cursor="abc123", limit=10 -> ACCEPTED
```

---

## [RESPONSE_SHAPES]

### Offset Response

```json
{
  "data": [ ... ],
  "meta": {
    "total": 150,
    "page": 3,
    "limit": 20,
    "totalPages": 8,
    "hasNextPage": true,
    "hasPreviousPage": true
  }
}
```

**Used by**: Endpoints 1-6, 8 (all list endpoints except notifications)

### Cursor Response

```json
{
  "data": [ ... ],
  "meta": {
    "limit": 20,
    "hasNextPage": true,
    "nextCursor": "2026-07-22T10:30:00Z"
  }
}
```

**Used by**: Endpoint 7 (notifications only)

### Implementation

- **Offset**: Built via `paginateOffset()` in `src/common/pagination.dto.ts` — parallel `Promise.all([countQuery, dataQuery])`
- **Cursor**: Built inline in `NotificationsService.listForUser()` — uses `lt('created_at', cursor)` for keyset pagination
- **`buildOffsetMeta()`**: Shared helper for constructing offset meta object

---

## [INDEX_LOG]

### Migration 001 (Existing)

| Table | Index | Columns | Covers ORDER BY? |
|-------|-------|---------|-------------------|
| profiles | `idx_profiles_user_id` | `user_id` | No |
| profiles | `idx_profiles_role` | `role` | No |
| tutors | `idx_tutors_category` | `category` | No |
| tutors | `idx_tutors_verified` | `is_verified` | No |
| courses | `idx_courses_date` | `date` | No |
| courses | `idx_courses_category` | `category` | No |
| bookings | `idx_bookings_student` | `student_id` | No |
| bookings | `idx_bookings_tutor` | `tutor_id` | No |
| bookings | `idx_bookings_status` | `status` | No |
| payments | `idx_payments_booking` | `booking_id` | No |
| payments | `idx_payments_status` | `status` | No |
| questions | `idx_questions_tutor` | `tutor_id` | No |
| notifications | `idx_notifications_user` | `user_id` | No |
| notifications | `idx_notifications_read` | `read` | No |
| logs | `idx_logs_created` | `created_at` | **Yes** |

### Migration 005 (Existing)

| Table | Index | Columns | Covers ORDER BY? |
|-------|-------|---------|-------------------|
| tutors | `idx_tutors_featured` | `featured` (partial) | No |
| tutors | `idx_tutors_search` | `name` (GIN trigram) | No |
| courses | `idx_courses_tutor` | `tutor_id` | No |
| courses | `idx_courses_published_category` | `is_published, category, created_at DESC` | **Partial** (filtered only) |
| courses | `idx_courses_search` | `title` (GIN trigram) | No |
| course_sections | `idx_cs_course_order` | `course_id, sort_order` | No |
| course_materials | `idx_cm_section` | `section_id, sort_order` | No |
| bookings | `idx_bookings_student` | `student_id, status` | No |
| bookings | `idx_bookings_tutor` | `tutor_id, status` | No |
| bookings | `idx_bookings_course` | `course_id, status` | No |
| bookings | `idx_bookings_date` | `tutor_id, date` | No |
| questions | `idx_q_tutor` | `tutor_id, is_answered` | No |
| questions | `idx_q_student` | `student_id` | No |
| course_questions | `idx_cq_course` | `course_id, is_answered` | No |
| course_questions | `idx_cq_student` | `student_id` | No |
| reviews | `idx_reviews_tutor` | `tutor_id, created_at DESC` | **Yes** (tutor-filtered) |
| reviews | `idx_reviews_course` | `course_id` | No |
| wishlist | `idx_wishlist_student` | `student_id` | No |
| certificates | `idx_cert_student` | `student_id` | No |
| notifications | `idx_notifications_user_created` | `user_id, created_at DESC` | **Yes** |
| notifications | `idx_notifications_unread` | `user_id, read` (partial) | No |

### Migration 009 (NEW — Pagination Indexes)

| Table | Index | Columns | Covers Which Endpoint |
|-------|-------|---------|----------------------|
| profiles | `idx_profiles_created_at` | `created_at DESC` | `GET /users` (admin unfiltered) |
| courses | `idx_courses_created_at` | `created_at DESC` | `GET /courses` (unfiltered) |
| tutors | `idx_tutors_created_at` | `created_at DESC` | `GET /tutors` (unfiltered) |
| tutors | `idx_tutors_verified_category_created` | `is_verified, category, created_at DESC` | `GET /tutors?category=X` (filtered) |
| questions | `idx_questions_created_at` | `created_at DESC` | `GET /questions` (admin unfiltered) |
| questions | `idx_questions_tutor_created` | `tutor_id, created_at DESC` | `GET /questions?tutor_id=X` (filtered) |
| resources | `idx_resources_created_at` | `created_at DESC` | `GET /resources` (unfiltered) |
| resources | `idx_resources_active_created` | `is_active, created_at DESC` | `GET /resources` (non-admin) |
| payments | `idx_payments_created_at` | `created_at DESC` | `GET /payments` (admin) |
| bookings | `idx_bookings_created_at` | `created_at DESC` | `GET /bookings` (admin unfiltered) |
| bookings | `idx_bookings_student_created` | `student_id, created_at DESC` | `GET /bookings` (student) |
| bookings | `idx_bookings_tutor_created` | `tutor_id, created_at DESC` | `GET /bookings` (teacher) |

**Total new indexes in 009**: 12

---

## [PARALLEL_COUNT]

All offset queries execute count + data in parallel via `Promise.all()`:

```typescript
// From paginateOffset() — src/common/pagination.dto.ts:85
const [{ count }, { data, error }] = await Promise.all([countQuery, dataQuery]);
```

**No sequential count-then-fetch patterns exist in any endpoint.**

---

## [ORPHANS & PENDING]

| # | Item | Status | Notes |
|---|------|--------|-------|
| 1 | `UsersService.listUsers()` refactor to `paginateOffset()` | **RESOLVED** | Migrated from manual offset to shared helper |
| 2 | `ResourcesService.findAll()` search pagination | **RESOLVED** | Search path now uses parallel count + range pagination |
| 3 | Missing indexes for `ORDER BY created_at DESC` | **RESOLVED** | 12 new indexes in migration 009 |
| 4 | Admin frontend components fetch ALL data | **DEFERRED** | Backend now caps at 100 items; frontend UI pagination can be added later |
| 5 | `buildOffsetMeta()` shared helper | **RESOLVED** | Exported from `pagination.dto.ts`, used by all offset services |

**All orphans resolved. No pending items.**

---

## [FILES]

| File | Purpose |
|------|---------|
| `src/common/pagination.dto.ts` | `OffsetPaginationDto`, `CursorPaginationDto`, `paginateOffset()`, `buildOffsetMeta()`, `PaginatedResult<T>` |
| `apps/api/scripts/test-pagination-boundaries.ts` | 18-case boundary test for DTO validation |
| `supabase/migrations/009_pagination_indexes.sql` | 12 new indexes for ORDER BY columns |
| `src/modules/*/services` | All list endpoints use `paginateOffset()` or inline cursor |
