-- Assertion-based regression suite. Run as superuser AFTER migrations 001-017.
-- Any failed expectation raises an exception => non-zero exit with psql -v ON_ERROR_STOP=1.
\set ON_ERROR_STOP 1

TRUNCATE auth.users CASCADE;
INSERT INTO auth.users(id,email) VALUES
 ('aaaaaaaa-0000-0000-0000-000000000001','student@x.dz'),('aaaaaaaa-0000-0000-0000-000000000002','tutor@x.dz'),
 ('aaaaaaaa-0000-0000-0000-000000000003','admin@x.dz'),('aaaaaaaa-0000-0000-0000-000000000004','student2@x.dz');
INSERT INTO profiles(user_id,full_name,role) VALUES
 ('aaaaaaaa-0000-0000-0000-000000000001','Student One','student'),('aaaaaaaa-0000-0000-0000-000000000002','Tutor Two','teacher'),
 ('aaaaaaaa-0000-0000-0000-000000000003','Admin Three','admin'),('aaaaaaaa-0000-0000-0000-000000000004','Student Four','student');
INSERT INTO tutors(id,user_id,name,hourly_rate,is_verified) VALUES
 ('bbbbbbbb-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000002','Tutor Two',2000,false);
INSERT INTO courses(id,tutor_id,title,date,time,price,seats_left,is_published) VALUES
 ('cccccccc-0000-0000-0000-000000000001','bbbbbbbb-0000-0000-0000-000000000001','Math',current_date+3,'10:00',3000,1,true),
 ('cccccccc-0000-0000-0000-000000000002','bbbbbbbb-0000-0000-0000-000000000001','Physics',current_date+4,'11:00',4000,5,true);

-- act(uid, db_role, statement) -> 'ok' | 'denied' | sqlstate ; rows affected are returned as 'rows:N'
CREATE FUNCTION pg_temp.act(uid text, db_role text, stmt text) RETURNS text LANGUAGE plpgsql AS $$
DECLARE n int;
BEGIN
  PERFORM set_config('request.jwt.claim.sub', coalesce(uid,''), true);
  PERFORM set_config('request.jwt.claims', json_build_object('sub',uid,'role',db_role)::text, true);
  EXECUTE format('SET LOCAL ROLE %I', db_role);
  EXECUTE stmt;
  GET DIAGNOSTICS n = ROW_COUNT;
  RESET ROLE;
  RETURN 'rows:'||n;
EXCEPTION WHEN insufficient_privilege THEN RESET ROLE; RETURN 'denied';
          WHEN OTHERS THEN RESET ROLE; RETURN SQLSTATE||':'||SQLERRM;
END $$;
CREATE FUNCTION pg_temp.expect(label text, actual text, expected text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  IF actual IS DISTINCT FROM expected THEN RAISE EXCEPTION 'FAIL %: expected [%] got [%]', label, expected, actual; END IF;
  RAISE NOTICE 'pass %', label;
END $$;

-- ---- Attacks that MUST be denied ----
SELECT pg_temp.expect('A1 student cannot self-promote to admin',
  pg_temp.act('aaaaaaaa-0000-0000-0000-000000000001','authenticated',$q$UPDATE profiles SET role='admin' WHERE user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$),'denied');
SELECT pg_temp.expect('A1b nobody can self-insert an admin profile',
  pg_temp.act('aaaaaaaa-0000-0000-0000-000000000099','authenticated',$q$INSERT INTO profiles(user_id,full_name,role) VALUES ('aaaaaaaa-0000-0000-0000-000000000099','M','admin')$q$),'denied');
UPDATE tutors SET is_verified = true;
SELECT pg_temp.expect('A2 tutor cannot edit rating/is_verified',
  pg_temp.act('aaaaaaaa-0000-0000-0000-000000000002','authenticated',$q$UPDATE tutors SET rating=5, review_count=999 WHERE user_id='aaaaaaaa-0000-0000-0000-000000000002'$q$),'denied');
UPDATE tutors SET is_verified = false;
SELECT pg_temp.expect('A3 no self-made confirmed booking',
  pg_temp.act('aaaaaaaa-0000-0000-0000-000000000001','authenticated',$q$INSERT INTO bookings(student_id,tutor_id,date,start_time,total_price,status) VALUES ('aaaaaaaa-0000-0000-0000-000000000001','bbbbbbbb-0000-0000-0000-000000000001',current_date,'10:00',0,'confirmed')$q$),'denied');
SELECT pg_temp.expect('A4 no self-approved payment',
  pg_temp.act('aaaaaaaa-0000-0000-0000-000000000001','authenticated',$q$INSERT INTO payments(booking_id,student_id,amount,method,status) VALUES (gen_random_uuid(),'aaaaaaaa-0000-0000-0000-000000000001',1,'ccp','approved')$q$),'denied');
SELECT pg_temp.expect('A6 anon cannot write logs',  pg_temp.act(NULL,'anon',$q$INSERT INTO logs(level,message) VALUES ('x','y')$q$),'denied');
SELECT pg_temp.expect('A6b anon cannot read logs',  pg_temp.act(NULL,'anon',$q$SELECT * FROM logs$q$),'denied');
SELECT pg_temp.expect('A8 users cannot call checkout RPC',
  pg_temp.act('aaaaaaaa-0000-0000-0000-000000000004','authenticated',$q$SELECT checkout_cart('aaaaaaaa-0000-0000-0000-000000000004','ccp',NULL,NULL,'evil')$q$),'denied');
SELECT pg_temp.expect('A9 users cannot call confirm_payment',
  pg_temp.act('aaaaaaaa-0000-0000-0000-000000000004','authenticated',$q$SELECT confirm_payment(gen_random_uuid(),'x','y','z',1,'{}')$q$),'denied');

-- ---- Legit behaviour that MUST keep working ----
SELECT pg_temp.expect('B1 student edits own name',
  pg_temp.act('aaaaaaaa-0000-0000-0000-000000000001','authenticated',$q$UPDATE profiles SET full_name='Renamed' WHERE user_id='aaaaaaaa-0000-0000-0000-000000000001'$q$),'rows:1');
SELECT pg_temp.expect('B2 unverified tutor reads own row',
  pg_temp.act('aaaaaaaa-0000-0000-0000-000000000002','authenticated',$q$SELECT 1 FROM tutors$q$),'rows:1');
SELECT pg_temp.expect('B3 admin sees all profiles through RLS',
  pg_temp.act('aaaaaaaa-0000-0000-0000-000000000003','authenticated',$q$SELECT 1 FROM profiles$q$),'rows:4');
SELECT pg_temp.expect('B4 student sees only own profile',
  pg_temp.act('aaaaaaaa-0000-0000-0000-000000000001','authenticated',$q$SELECT 1 FROM profiles$q$),'rows:1');

-- ---- Checkout RPC ----
INSERT INTO carts(id,user_id) VALUES ('eeeeeeee-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001'),('eeeeeeee-0000-0000-0000-000000000004','aaaaaaaa-0000-0000-0000-000000000004');
INSERT INTO cart_items(cart_id,course_id,tutor_id,unit_price,quantity) VALUES
 ('eeeeeeee-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000001','bbbbbbbb-0000-0000-0000-000000000001',3000,1),
 ('eeeeeeee-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000002','bbbbbbbb-0000-0000-0000-000000000001',4000,2);
SELECT pg_temp.expect('C1 checkout succeeds', pg_temp.act(NULL,'service_role',$q$SELECT checkout_cart('aaaaaaaa-0000-0000-0000-000000000001','ccp',NULL,NULL,'u1:k1')$q$),'rows:1');
SELECT pg_temp.expect('C1b 2 bookings, 2 payments, seats 0/3, cart empty',
  (SELECT (SELECT count(*) FROM bookings)||'/'||(SELECT count(*) FROM payments)||'/'||(SELECT string_agg(seats_left::text,',' ORDER BY title) FROM courses)||'/'||(SELECT count(*) FROM cart_items WHERE cart_id='eeeeeeee-0000-0000-0000-000000000001')),'2/2/0,3/0');
SELECT pg_temp.expect('C2 replay does not duplicate', pg_temp.act(NULL,'service_role',$q$SELECT checkout_cart('aaaaaaaa-0000-0000-0000-000000000001','ccp',NULL,NULL,'u1:k1')$q$),'rows:1');
SELECT pg_temp.expect('C2b still 2 bookings', (SELECT count(*)::text FROM bookings),'2');
INSERT INTO cart_items(cart_id,course_id,tutor_id,unit_price,quantity) VALUES
 ('eeeeeeee-0000-0000-0000-000000000004','cccccccc-0000-0000-0000-000000000002','bbbbbbbb-0000-0000-0000-000000000001',4000,2),
 ('eeeeeeee-0000-0000-0000-000000000004','cccccccc-0000-0000-0000-000000000001','bbbbbbbb-0000-0000-0000-000000000001',3000,1);
SELECT pg_temp.expect('C3 sold-out course rejects with 23514', left(pg_temp.act(NULL,'service_role',$q$SELECT checkout_cart('aaaaaaaa-0000-0000-0000-000000000004','ccp',NULL,NULL,'u4:k1')$q$),5),'23514');
SELECT pg_temp.expect('C3b failure rolled back (physics seats still 3, cart kept)',
  (SELECT seats_left::text FROM courses WHERE title='Physics')||'/'||(SELECT count(*) FROM cart_items WHERE cart_id='eeeeeeee-0000-0000-0000-000000000004'),'3/2');
DELETE FROM cart_items WHERE cart_id='eeeeeeee-0000-0000-0000-000000000004' AND course_id='cccccccc-0000-0000-0000-000000000001';
SELECT pg_temp.expect('C4 empty cart rejected', left(pg_temp.act(NULL,'service_role',$q$SELECT checkout_cart('aaaaaaaa-0000-0000-0000-000000000001','ccp',NULL,NULL,'u1:k2')$q$),5),'22023');
UPDATE cart_items SET unit_price = 1 WHERE cart_id='eeeeeeee-0000-0000-0000-000000000004';
SELECT pg_temp.expect('C5 tampered cart price rejected (40001)', left(pg_temp.act(NULL,'service_role',$q$SELECT checkout_cart('aaaaaaaa-0000-0000-0000-000000000004','ccp',NULL,NULL,'u4:k2')$q$),5),'40001');
UPDATE cart_items SET unit_price = 4000 WHERE cart_id='eeeeeeee-0000-0000-0000-000000000004';
SELECT pg_temp.expect('C6 honest cart passes', pg_temp.act(NULL,'service_role',$q$SELECT checkout_cart('aaaaaaaa-0000-0000-0000-000000000004','baridimob',NULL,NULL,'u4:k3')$q$),'rows:1');
SELECT pg_temp.expect('C6b server price used (booking = 8000)', (SELECT total_price::text FROM bookings WHERE student_id='aaaaaaaa-0000-0000-0000-000000000004'),'8000');

-- ---- confirm_payment ----
SELECT id AS pid, amount AS pamt FROM payments WHERE student_id='aaaaaaaa-0000-0000-0000-000000000004' \gset
SELECT pg_temp.expect('D1 wrong amount is not confirmed', (SELECT confirm_payment(:'pid','chargily','e1','checkout.paid',:pamt+1,'{}')->>'status'),'amount_mismatch');
SELECT pg_temp.expect('D2 right amount confirms',        (SELECT confirm_payment(:'pid','chargily','e2','checkout.paid',:pamt,'{}')->>'status'),'confirmed');
SELECT pg_temp.expect('D3 replayed event is a no-op',     (SELECT confirm_payment(:'pid','chargily','e2','checkout.paid',:pamt,'{}')->>'status'),'duplicate');
SELECT pg_temp.expect('D4 new event on approved payment', (SELECT confirm_payment(:'pid','chargily','e3','checkout.paid',:pamt,'{}')->>'status'),'already_approved');
SELECT pg_temp.expect('D5 unknown payment id',            (SELECT confirm_payment(gen_random_uuid(),'chargily','e4','checkout.paid',1,'{}')->>'status'),'unknown_payment');
SELECT pg_temp.expect('D6 booking confirmed', (SELECT b.status::text FROM bookings b JOIN payments p ON p.booking_id=b.id WHERE p.id=:'pid'),'confirmed');
\echo ALL DB SECURITY TESTS PASSED
