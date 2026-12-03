> ⚠️ **SUPERSEDED (revision 2).** The web now shares the leader's Supabase backend (ADR 008). Do not execute this task; see `tasks/STATUS.md` and the A-track. Kept only if the legacy NestJS path is explicitly revived.

# T04 — API correctness fixes (F11–F14, F17)

1. **Bookings** (`bookings.controller/service`): remove `total_price` and `status` from the create DTO. Price = `courses.price`
   (course booking) or `tutors.hourly_rate × duration` (1-to-1), computed server-side. Reject past dates, unpublished courses,
   and a booking on a tutor's own account. Seat decrement only inside an RPC/transaction (reuse `checkout_cart` logic; for 1-to-1
   bookings add `create_booking(...)` RPC in `020_create_booking.sql`, service_role only, checks overlap with the tutor's schedule).
2. **Payments verify**: DTO with `@IsIn(['approved','rejected'])`, actor = authenticated admin id/email in the audit row,
   approval calls `confirm_payment` with provider `manual` and event id `<payment_id>:<decision>`; rejection sets payment
   `rejected`, booking `cancelled`, seat restored (RPC `reject_payment`, service_role only, idempotent).
3. **Payment create**: only for the caller's own `pending` booking, amount from the booking (ignore client amount), one payment per booking.
4. **Receipt endpoint**: escape every interpolated value (`sanitize-html` with no tags, or a template function); remove inline
   `onclick`; return `Content-Disposition` + a `print` stylesheet; add test with `<script>` in a tutor name.
5. **Password reset**: v2 uses Supabase Auth (`resetPasswordForEmail`, redirect to `/reset-password`). Keep the v1 endpoint but
   return 410 with a message pointing to the new flow once v1 is retired; delete `password_resets` use in new code.
6. **Admin**: DTO + `class-validator` for every admin body (`@IsIn` roles/statuses, `@IsInt @Min/@Max` pagination);
   permission check uses `admin_permissions.tier==='super' || permissions.includes(x)`; log every admin write to `audit_log`.
7. Global `ValidationPipe({ whitelist:true, forbidNonWhitelisted:true, transform:true })` if not already; consistent error shape
   `{ code, message, requestId }`; add `X-Request-Id`.

## Verify
`npm run build && npm test`; tests cover: client cannot set price/status; user cannot pay another user's booking; wrong decision rejected with 400;
XSS test on receipt; non-super admin without the permission gets 403.
