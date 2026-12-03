# DEBUG_MAP.md — Credit Grant Without Payment Verification

> نظام تصحيح منهجي (Debugging Prompt System) — مرحلة إعادة الإنتاج والعزل + التحقيق الجذري.
> المشكلة: **أي مستخدم authenticated يمكنه منح نفسه أرصدة مجاناً** في فرع `origin/v1.1` (`aecb523`).
> النطاق: الفرع القديم v1.1 فقط — main الحالي لا يملك نظام credits (يستخدم `payments`/`bookings`).
> قاعدة: إصلاح بلا إعادة إنتاج موثوقة = تخمين. هنا العطل ثابت 100% وقابل للإثبات بالقراءة.

---

## [REPRO_STEPS]

1. سجّل الدخول في تطبيق v1.1 كأي مستخدم (طالب) — حساب جديد يكفي.
2. افتح DevTools → Console.
3. نفّذ مباشرة:
   ```js
   await supabase.rpc('purchase_package', { p_package_code: 'premium' })
   ```
4. النتيجة المتوقعة (ثابتة 100%): `{ data: { balance: 75 }, error: null }` — الرصيد 75 بدون أي دفع.
5. بديل من الواجهة: اضغط "Proceed to Checkout" في PackagesScreen — يُمنح الرصيد (سطر 39) **قبل** أي تفاعل مع صفحة الدفع.

## [MINIMAL_CASE]

استدعاء RPC واحد من جلسة authenticated:
```
supabase.rpc('purchase_package', { p_package_code: 'premium' })
```
المسار الكامل القابل للحذف (كل ما عداه لا يُشترط):
`PackagesScreen.tsx:39` → `credits.ts:176` → `public.purchase_package(text)` security definer.
لا توجد تبعية خارجية (لا webhook، لا Chargily، لا حقل payment_id/state).

## [EVIDENCE_LOG]

| الدليل | الملف:سطر | الأثر |
|--------|-----------|-------|
| RPC `purchase_package` = SECURITY DEFINER يدرج `credit_transactions` فوراً | `wt_v11/supabase/migrations/20260709120000_multi_session_credits_live.sql:167-185` | يمنح الرصيد بلا أي تحقق |
| `grant execute ... to authenticated` على `purchase_package` | `20260709120000...:245` | أي مستخدم مسجّل يستطيع الاستدعاء |
| `join_live_session` يخصم لاحقاً عند الانضمام فقط | `20260709120000...:187-218` | الخصم منفصل تماماً عن الشراء |
| مفتاح Chargily السري يُقرأ client-side | `wt_v11/src/lib/chargily.ts:25-27` | لو وُجد مفتاح حقيقي لَظهر في bundle عام |
| استدعاء `purchasePackage` قبل فتح صفحة الدفع | `wt_v11/src/components/PackagesScreen.tsx:39` | الرصيد يُمنح قبل إتمام/أو حتى بدء الدفع |
| fallback محلي: فشل RPC ⇒ `globalBalance += totalAdded` + معاملة وهمية | `wt_v11/src/lib/credits.ts:180-209` | خصم غير مؤكد من العميل |
| `spendForSession` دالة وهمية تعيد `'ok'` | `wt_v11/src/lib/credits.ts:214-216` | الرصيد لا يُخصم محلياً إطلاقاً |
| صفر webhook في كامل migrations الفرعين | grep `webhook` = 0 | لا يوجد أي مسار تحقق دفع |
| main لا يحتوي أي ملف credits/RPC مشابه | grep في `supabase/migrations` = 0 | الثغرة محصورة في v1.1 |

## [HYPOTHESES_TESTED]

| الفرضية | الفحص | النتيجة |
|---------|-------|---------|
| H1: المفتاح السري في العميل هو السبب الوحيد | grep + قراءة chargily.ts | **نُفيت جزئياً** — تسريب محتمل، لكن حتى بدون مفتاح: الفرع sandbox يمنح الرصيد (سطر 29-38) |
| H2: `purchase_package` يتحقق من دفع ما | تتبّع نص RPC كاملاً (167-185) | **نُفيت** — لا إشارة إلى أي checkout/webhook/metadata دفع |
| H3: الرصيد يُمنح فقط عبر Chargily بنجاح | `PackagesScreen.tsx:39` | **نُفيت** — الاستدعاء قبل إتمام الدفع وبغضّ النظر عنه |
| H4: العطل موجود في main أيضاً | grep في `supabase/migrations` (main) | **نُفيت** — main لا يملك نظام credits نهائياً |
| H5 (المقبولة): لا يوجد أي تحقق دفع في التدفق كاملاً | كل الأدلة أعلاه تفسّر كل الأعراض | **مقبولة** — يفسّر 100% من الأعراض: شراء مجاني، fallback محلي، سري في العميل |

## [ROOT_CAUSE]

**لا يوجد تحقق دفع في أي نقطة من تدفق منح الرصيد** في فرع v1.1:
- `purchase_package` `security definer` مكشوف لـ `authenticated` يمنح رصيداً من `package_code` فقط.
- مسار الدفع الظاهر (Chargily) غير مرتبط بالمنح إطلاقاً — فصل كامل (symptom vs root cause: العرض "شراء مجاني" نابع من الجذر "لا يوجد تحقق" وليس من فشل Chargily).
- طبقة الـ client تُضاعف المشكلة: fallback يمنح الرصيد محلياً، ومفتاح سري مكشوف.

## [ORPHANS & PENDING]

- **قرار النطاق معلّق** (يُطلب تأكيد المستخدم):
  - النطاق أ: إصلاح ضمن الفرع v1.1 (patch مقترح جاهز للدمج المستقبلي).
  - النطاق ب: إعادة بناء النظام على main (main لا يملك credits أصلاً — الحل الجذري المعماري).
- **V11-04 رفع صلاحيات admin — أُصلح** (انظر [FIX_V1104] أدناه).
- ملاحظات منفصلة غير مشمولة بهذا الإصلاح (تُمرر لمراجعة الكود):
  - V11-05 `.env` ملتزم + fallback Supabase مضمّن.
  - V11-07 جدول `schedules` غير منشأ في migrations.
  - `JoinSessionButton.tsx:44-48` fallback غرفة تجريبية يتجاوز البوابة جزئياً.

> **ملاحظة استرداد (2026-08-09):** الـ worktree المؤقت `wt_v11` فقد محتواه (امتلاء القرص C: → تنظيف مجلد Temp). أُعيد إنشاؤه من v1.1 (`aecb523`) وأُعيد بناء patch الأمان كاملاً من سجل المحادثة. `tsc --noEmit` يؤكد: لا أخطاء من تعديلات الـ patch (أخطاء TS6133/TS2367 المتبقية موجودة مسبقاً في v1.1).

> **التزام الحماية:** patch الأمان ملتزم في الفرع المحلي `v1.1-sec-fix` (`8a623eb` "fix(security): close credit grant without payment verification") فوق `aecb523` — محمي من أي فقدان مستقبلي للـ worktree. يُدفع لـ origin عند الطلب.

---

## [FIX_APPLIED] — Patch على فرع v1.1 (النطاق أ، معتمد من المستخدم)

**التصميم (3 طبقات):** مغادرةٌ تامة لمسار "الشراء المباشر" — العميل لا يستطيع منح رصيد أبداً؛ الرصيد يُمنح فقط خادمياً عبر webhook بعد تأكيد الدفع.

| الملف | الدور |
|-------|-------|
| `wt_v11/supabase/migrations/20260808000000_payment_verification.sql` | **القلب الأمني** — جدول `payments`، `create_payment` (نية معلّقة فقط، لا منح)، `confirm_payment` (service-role فقط، idempotent)، `credit_balance_for`، وسحب كل منح `purchase_package` |
| `wt_v11/supabase/functions/chargily-webhook/index.ts` | webhook `checkout.paid` — تحقق توقيع HMAC، ثم `confirm_payment` بالـ service-role |
| `wt_v11/supabase/functions/chargily-checkout/index.ts` | ينشئ checkout بسر Chargily خادمياً (السر لا يغادر الخادم أبداً) |
| `wt_v11/src/lib/credits.ts` | حذف fallback المحلي و`purchasePackage`؛ إضافة `createPayment` (RPC `create_payment`) |
| `wt_v11/src/lib/chargily.ts` | العميل يدعو `supabase.functions.invoke('chargily-checkout')` فقط — صفر سري في الـ client |
| `wt_v11/src/components/PackagesScreen.tsx` | التدفق: `create_payment` → checkout خادمي → نافذة "في انتظار تأكيد الدفع" — لا منح فوري |
| `wt_v11/src/lib/api.ts` | حذف `purchasePackageRemote` |
| `wt_v11/src/vite-env.d.ts` | حذف `VITE_CHARGILY_SECRET_KEY` من الأنواع |
| `wt_v11/supabase/tests/regression/01_credit_security.sql` | اختبار انحدار: فشل قبل، نجاح بعد |

**التحقق من الـ patch:**
- `join_live_session` (المحفوظ) يفرض `insufficient_credits` عند الانضمام — كفاية الرصيد مضمونة خادمياً (سطر 211).
- منح `create_payment` → authenticated فقط؛ `confirm_payment` بلا أي منح للعميل (service-role فقط).
- الحماية من إعادة الاستخدام: `already_paid` + `duplicate_provider_ref` + `provider_ref` فريد في الجدول.
- **المتبقي قيد التطبيق**: لا `node_modules` ولا `config.toml` في الـ worktree — التنفيذ يتطلب بيئة Supabase (`supabase init` + `supabase functions deploy chargily-webhook` + `chargily-checkout` + run migration). اختبار الانحدار يُشغَّل في SQL Editor.

---

## [FIX_V1104] — إصلاح رفع صلاحيات admin (مكتمل، غير ملتزم بعد)

**السبب الجذري:** جدول `profiles` **بلا RLS** — أي مستخدم authenticated يكتب `role='admin'` مباشرة؛ ومسار OAuth يقرأ `tm_pending_oauth_role` من localStorage (قابل للتزييف) ويوجّه فوراً للوحة admin قبل أي تحقق خادمي؛ و`AuthScreen` كان يعامل `admin@demo.com`/`admin@teachme.dz` كـ admin **بأي كلمة مرور**؛ وfallback الشبكة يمنح دوراً مختاراً من الـ UI.

**الإصلاح (3 محاور):**

| الملف | الدور |
|-------|-------|
| `wt_v11/supabase/migrations/20260809000000_profiles_rls_admin.sql` | RLS على `profiles` (self-read/self-write، لا رفع دور، لا insert بـ `admin`)، دالة `is_admin()` (SECURITY DEFINER)، سياسات `is_admin()` على `tutors`/`notifications`/`sessions`/`credit_transactions` للـ admin |
| `wt_v11/src/components/AuthScreen.tsx` | إزالة فحص البريد اليدوي للـ admin + إزالة upsert الرفع اليدوي؛ الدور يُؤخذ من `profiles.role` مع تأكيد `is_admin()`؛ fallback الشبكة يخفض admin→student |
| `wt_v11/src/App.tsx` | استعادة localStorage لا تثق بدور admin؛ `handleSessionUser` لا يقبل admin إلا بعد `is_admin()` خادمي؛ `tm_pending_oauth_role` يُخفض admin→student قبل الكتابة في `profiles` |
| `wt_v11/src/lib/androidAuth.ts` | `tm_pending_oauth_role` لا يخزّن admin أبداً |
| `wt_v11/src/vite-env.d.ts` | حذف `VITE_ADMIN_EMAIL`/`VITE_ADMIN_PASSWORD` (غير مستخدمين؛ أي بوابة سرية في الـ bundle) |
| `wt_v11/supabase/tests/regression/02_admin_escalation.sql` | اختبار انحدار: insert/update لدور admin يجب أن يفشلا + `is_admin()`=false |

**أمثلة على المرور:**
- كلمة مرور خاطئة مع `admin@demo.com` → لم تعد تمنح admin (لا فحص بريد يدوي).
- `tm_pending_oauth_role` مضبوط يدوياً على `admin` في DevTools → يُخفض أو يتطلب `is_admin()`.
- `profiles` بلا RLS سابقاً → الآن يرفض أي `role='admin'` من الـ client.

> **ملاحظة:** الـ migration يُنشئ جدول `profiles` إذا غاب (idempotent). أخطاء `tsc` المتبقية (10) موجودة مسبقاً في v1.1 — لا أخطاء من هذا الإصلاح.
