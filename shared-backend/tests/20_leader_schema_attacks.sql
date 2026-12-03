-- Assertion suite for the SHARED backend (leader's schema) after S01. Needs a DB where the leader's
-- schema was replayed (scripts/leader-schema-test.sh builds an approximation) and S01 applied.
\set ON_ERROR_STOP 1
DO $$ DECLARE r record; BEGIN FOR r IN select tgname from pg_trigger where tgrelid='auth.users'::regclass and not tgisinternal LOOP EXECUTE format('DROP TRIGGER %I ON auth.users', r.tgname); END LOOP; END $$;
TRUNCATE auth.users CASCADE;
INSERT INTO auth.users(id,email) VALUES ('aaaaaaaa-0000-0000-0000-000000000001','s@x.dz'),('aaaaaaaa-0000-0000-0000-000000000002','t@x.dz');
INSERT INTO profiles(user_id,full_name,role) VALUES ('aaaaaaaa-0000-0000-0000-000000000001','S','student'),('aaaaaaaa-0000-0000-0000-000000000002','T','tutor');
INSERT INTO tutors(id,user_id,name,hourly_rate,status,is_verified,email,phone,id_document_url)
 VALUES ('bbbbbbbb-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000002','T',2000,'approved',true,'secret@x.dz','0555','https://x/id.png');
INSERT INTO rooms(id,host_user_id) VALUES ('11111111-1111-1111-1111-111111111111','aaaaaaaa-0000-0000-0000-000000000002');

CREATE FUNCTION pg_temp.act(uid text, db_role text, stmt text) RETURNS text LANGUAGE plpgsql AS $$
DECLARE n int;
BEGIN
  PERFORM set_config('request.jwt.claim.sub', coalesce(uid,''), true);
  PERFORM set_config('request.jwt.claims', json_build_object('sub',uid,'role',db_role)::text, true);
  EXECUTE format('SET LOCAL ROLE %I', db_role); EXECUTE stmt; GET DIAGNOSTICS n = ROW_COUNT; RESET ROLE; RETURN 'rows:'||n;
EXCEPTION WHEN insufficient_privilege THEN RESET ROLE; RETURN 'denied';
          WHEN OTHERS THEN RESET ROLE; RETURN SQLSTATE||':'||SQLERRM;
END $$;
CREATE FUNCTION pg_temp.expect(label text, actual text, expected text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF actual IS DISTINCT FROM expected THEN RAISE EXCEPTION 'FAIL %: expected [%] got [%]', label, expected, actual; END IF; RAISE NOTICE 'pass %', label; END $$;

SELECT pg_temp.expect('L2 anon cannot read base tutors (PII)', pg_temp.act(NULL,'anon',$q$SELECT email FROM tutors$q$),'denied');
SELECT pg_temp.expect('L2b anon can read public directory view', pg_temp.act(NULL,'anon',$q$SELECT name FROM public_tutors_directory$q$),'rows:1');
SELECT pg_temp.expect('L2c directory view has no live-room link column',
  (SELECT count(*)::text FROM information_schema.columns WHERE table_name='public_tutors_directory' AND column_name IN ('email','phone','id_document_url','active_session_url')),'0');
SELECT pg_temp.expect('L2d anon cannot read approved_tutors_public (has active_session_url)', pg_temp.act(NULL,'anon',$q$SELECT 1 FROM approved_tutors_public$q$),'denied');
SELECT pg_temp.expect('L3 student cannot insert a booking', pg_temp.act('aaaaaaaa-0000-0000-0000-000000000001','authenticated',
  $q$INSERT INTO bookings(student_id,tutor_id,date,start_time,total_price,status) VALUES ('aaaaaaaa-0000-0000-0000-000000000001','bbbbbbbb-0000-0000-0000-000000000001',current_date,'10:00',0,'confirmed')$q$),'denied');
SELECT pg_temp.expect('L7 student cannot self-join a room', pg_temp.act('aaaaaaaa-0000-0000-0000-000000000001','authenticated',
  $q$INSERT INTO room_participants(room_id,user_id) VALUES ('11111111-1111-1111-1111-111111111111','aaaaaaaa-0000-0000-0000-000000000001')$q$),'denied');
SELECT pg_temp.expect('L8 student cannot create a room', pg_temp.act('aaaaaaaa-0000-0000-0000-000000000001','authenticated',
  $q$INSERT INTO rooms(id,host_user_id) VALUES ('22222222-2222-2222-2222-222222222222','aaaaaaaa-0000-0000-0000-000000000001')$q$),'denied');
SELECT pg_temp.expect('L9 nobody writes credit ledger', pg_temp.act('aaaaaaaa-0000-0000-0000-000000000001','authenticated',
  $q$INSERT INTO credit_transactions(student_id,amount,type) VALUES ('aaaaaaaa-0000-0000-0000-000000000001',999,'purchase')$q$),'denied');
SELECT pg_temp.expect('L10 anon cannot call book_sessions', (SELECT has_function_privilege('anon','public.book_sessions(uuid,jsonb)','EXECUTE')::text),'false');
SELECT pg_temp.expect('L10b authenticated can call book_sessions', (SELECT has_function_privilege('authenticated','public.book_sessions(uuid,jsonb)','EXECUTE')::text),'true');
SELECT pg_temp.expect('L11 clients cannot call purchase_package', (SELECT has_function_privilege('authenticated','public.purchase_package(text)','EXECUTE')::text),'false');
SELECT pg_temp.expect('L12 clients cannot call register_user_account',
  (SELECT has_function_privilege('authenticated',p.oid,'EXECUTE')::text FROM pg_proc p WHERE proname='register_user_account'),'false');
SELECT pg_temp.expect('L13 role escalation still blocked by guard trigger (it raises 42501)', pg_temp.act('aaaaaaaa-0000-0000-0000-000000000001','authenticated',
  $q$UPDATE profiles SET role='admin' WHERE user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$),'denied');
SELECT pg_temp.expect('L13b role is still student', (SELECT role::text FROM profiles WHERE user_id='aaaaaaaa-0000-0000-0000-000000000001'),'student');
SELECT pg_temp.expect('L15 triggers still let a normal profile edit through', pg_temp.act('aaaaaaaa-0000-0000-0000-000000000001','authenticated',
  $q$UPDATE profiles SET full_name='Renamed' WHERE user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$),'rows:1');
SELECT pg_temp.expect('L14 student can still read own profile', pg_temp.act('aaaaaaaa-0000-0000-0000-000000000001','authenticated',$q$SELECT 1 FROM profiles$q$),'rows:1');
\echo ALL SHARED-BACKEND TESTS PASSED
