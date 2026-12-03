# A06 — Chat, notifications, follows and web push

1. Conversations/messages: Realtime subscriptions on `conversations`/`messages` (RLS-scoped), optimistic send, read receipts, unread badges, reconnect handling, per-conversation pagination; no tutor/student contact details exposed.
2. Notifications panel (Realtime), mark-as-read through the existing guarded update path (`notifications.update` is the only direct write allowed here).
3. Follows: `student_follows` insert/delete (allowed direct writes today).
4. Web Push: VAPID public key from env, `push_subscriptions` upsert, **one service worker** that merges push handling with the offline shell (`ok`-only navigation caching, never cache API/Supabase calls) — do not ship a second SW. Edge Function `send-live-push`: fix the leader's issues before enabling on web: escape `LIKE`/use equality on subject, rate-limit per tutor, send in parallel batches with timeout, localized payloads (AR/FR/EN), prune dead subscriptions.
5. Permission UX: ask for notification permission only after a user action ("notify me when X goes live"), explain why, handle denied state.

## Verify
Two browser sessions (student + tutor) on staging: message round-trip < 1s, unread counts match on the Android app account for the same user, push received on desktop Chrome, denied-permission state tested.
