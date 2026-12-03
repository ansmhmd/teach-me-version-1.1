# A07 — Live classroom (Jitsi + whiteboard) on the web

Reference (read, do not copy the authorization model): leader's `LiveMeetingRoom.tsx`, `ZoomViewerWidget.tsx`, `meetingService.ts`. Lazy-load the whole feature (`React.lazy`), the leader's bundle is 895 kB and the web budget is 200 kB for the entry chunk.
1. Join only through RPCs `ensure_live_room` / `join_live_session` / `start_tutor_live_session` / `end_tutor_live_session` (S01 removed direct inserts). The room id is never guessable (UUID or HMAC) and never shown in public views (S01 removed `active_session_url` from the public directory).
2. Jitsi: load `external_api.js` from `meet.jit.si` only inside the classroom route (CSP `script-src` allows it only there if possible); moderation: tutor is host, students muted on entry, draw permission through `set_student_draw_permission`; leave/end handled; camera/mic permission help screen; low-bandwidth mode.
3. Whiteboard: strokes/objects with Realtime, throttled writes (batch strokes per 100ms), storage bucket `whiteboard-media` signed URLs, size limits, undo for own strokes, fullscreen; works with touch and pen; no layout shift in RTL.
4. Production note: public `meet.jit.si` is acceptable for beta only; plan 8x8 JaaS (JWT rooms) or self-host before launch — write the decision in `docs/ADR-009-video.md`.
5. Capacity/abuse: max participants per room enforced in the RPC, host can remove a participant, report button creates an admin notification.

## Verify
Staging: tutor starts a session, enrolled student joins, a non-enrolled user cannot join (attempt logged), whiteboard strokes sync both ways, ending the session closes the room; Lighthouse on `/` unchanged by this feature (lazy chunk only).
