-- 011_realtime.sql
-- Enable Supabase Realtime on tables used by live Q&A and booking updates

-- Ensure the realtime publication includes the tables we subscribe to
ALTER PUBLICATION supabase_realtime ADD TABLE public.questions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.bookings;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
