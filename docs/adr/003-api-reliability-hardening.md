# ADR 003 — Additive API reliability hardening

- Status: accepted
- Date: 2026-11-27

## Context

A deep audit of the v1 API found security and reliability defects that block a
market-ready release:

- `POST /auth/forgot-password` returned a raw password-reset token.
- `@Throttle()` decorators were inert because `ThrottlerGuard` was not registered.
- `AdminPermissionGuard` allowed access when permission data was missing.
- Payment amount was accepted from the client without checking the booking price.
- Cart checkout wrote bookings, payments and seat changes in separate requests.
- Admin search interpolated user input into a PostgREST filter.
- Admin impersonation returned a fabricated token.
- Certificate HTML interpolated unescaped strings and hardcoded `Student`.
- DTOs for wishlist and chat accepted unvalidated/oversized input.
- Admin refunds wrote columns absent from the schema and used an enum value that did not exist.

## Decision

Fix these defects **without breaking existing v1 clients**:

- Keep all endpoint paths and response shapes stable except where the old response was unsafe.
- Move checkout into a `SECURITY DEFINER` PostgreSQL function called only by the service role.
- Add `checkout_requests` for idempotency and add missing refund columns/enum value in migration 015.
- Fail closed for missing permissions and unavailable impersonation rather than returning fake access.
- Sanitize search input before building a PostgREST `.or()` filter.
- Escape all dynamic certificate HTML and use the actual student profile name.

## Consequences

- Migration 015 must be applied before deploying the updated API.
- The checkout request optionally accepts `idempotency_key`; existing clients continue to work because the server generates one when omitted.
- Impersonation now returns 403 until a real signed short-lived flow exists. This is intentional: the prior token granted no access and only looked authorized.
- Refund data is now persisted and the `payment_status` enum accepts `refunded`.
- Remaining larger work (full API integration tests, certificate bucket strategy, deployment target) is tracked in `docs/SPEC.md`.
