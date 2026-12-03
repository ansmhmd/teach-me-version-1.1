# REVIEW_MAP.md — Full Audit: remote legacy branches

> مراجعة تدقيق شاملة (قراءة فقط) لفرعي github البعيدين غير المدموجين:
> - `origin/v1.1` @ `aecb523` (تطبيق Capacitor/Android، ملف `.env` ملتزم)
> - `origin/app-tech-me-ne-v-1.1` @ `360f470` (تطبيق صفحة واحدة قديم، 12 commit)
>
> نطاق المراجعة: الملفات المستخرجة عبر `git worktree` في
> `C:\Users\Star\AppData\Local\Temp\opencode\wt_v11` و `wt_apptech`.
> لم يُعدَّل أي كود. كل الأدلة بملف:سطر.
> - التحليل المعماري على main: نظيف (NestJS 11 API + RPC+RLS عبر `security definer`، ربط مباشر بالحزم، حالة مستقرة). الفرق البعيدان: تطبيقات قديمة لامركزية تعتمد على localStorage وdemo mode.

---

## [REVIEW_STANDARDS]

| # | المحور | المرجع / الملف | الحالة |
|---|--------|----------------|--------|
| 1 | الوعي الزمني / سياق المشروع | README + package.json (الفرعان) | لا يوجد Style Guide مخصص |
| 2 | مصفوفة المحاور (الأمن، المال، RLS، المنطق، الأداء، i18n، الصحة) | files scan | مكتمل أدناه |
| 3 | تصنيف الخطورة | Blocking / High / Medium / Low | مكتمل |
| 4 | الأدلة بسطر/ملف | كل بند يحمل `file:line` | مكتمل |
| 5 | فحص الاختبارات | glob `**/*.test.*` / `**/*.spec.*` | لا توجد اختبارات في أي فرع |
| 6 | الوعي الانحداري | مقارنة مع main (مكدس سليم) | لا merge-base؛ التحليل معماري |
| 7 | المخرجات | REVIEW_MAP.md + توصية صريحة | هذا الملف |

قاعدة التحذير المعلنة: أي سر/مفتاح ملتزم أو مكشوف في الـ client = **Blocking**.

---

## [BLOCKING_CRITERIA]

- أي مفتاح سري (Chargily/secret/رمز خدمة) موجود في العميل أو ملتزم في git.
- قدرة أي مستخدم authenticated على منح/إنشاء أرصدة دون تحقق دفع (مضاعفة/تشغيل بلا مقابل).
- تجاوز بوابة الخصم/الدفع من طرف العميل (fallback يكسب رصيداً محلياً).
- ثغرة ترخيص تسمح بالوصول لبيانات الآخرين (IDOR / رفع صلاحيات / دور مخترق).
- كود يتعطل فوراً عند التشغيل (جدول مفقود/مفتاح مفقود) — أي فرع لا يمكن تشغيله.

---

## [FINDINGS_LOG]

### A. origin/v1.1 — `aecb523`

| ID | المحور | الخطورة | الملف:سطر | الوصف / الأدلة |
|----|--------|---------|-----------|----------------|
| V11-01 | الأمن/المال | **Blocking** | `supabase/migrations/20260709120000_multi_session_credits_live.sql:167-185` | `purchase_package` هو `SECURITY DEFINER` يمنح أرصدة باقة **بدون أي تحقق دفع/webhook**. أي مستخدم authenticated يستدعيه مباشرة من العميل. |
| V11-02 | الأمن | **Blocking** | `src/lib/chargily.ts:25-27` | مفتاح Chargily السري يُقرأ من `import.meta.env.VITE_CHARGILY_SECRET_KEY` في **الـ client** ويُستخدم كـ Bearer token (سطر 44). أي مفتاح حقيقي يُسرب في الـ bundle إلى النطاق العام. |
| V11-03 | الأمن/المال | **Blocking** | `src/lib/credits.ts:174-209` | عند فشل RPC، `purchasePackage` **يزيد الرصيد محلياً** `globalBalance += totalAdded` + يُدرج معاملة وهمية في السجل. خصم غير مؤكد من العميل. |
| V11-04 | الأمن | **Blocking** | `src/App.tsx:93-107` | استعادة الجلسة من `localStorage('tm_user_session')` دون تحقق؛ و`AuthScreen.tsx:168-208` يمنح دور **admin** لأي بريد `admin@demo.com`/`admin@teachme.dz` ويُمرر المصادقة حتى لو فشلت `signInWithPassword` (تجاوز صلاحيات كامل). |
| V11-05 | الأمن/التكوين | **Blocking** | `.env` (ملتزم في git) + `src/lib/supabase.ts:3-4` | `.env` بالكامل داخل الفرع يتضمن `VITE_ADMIN_PASSWORD=password123` وفوقه fallback مضمّن لـ Supabase URL + anon key في المصدر. |
| V11-06 | المال/المنطق | **Blocking** | `src/components/PackagesScreen.tsx:39` | يُستدعى `purchasePackage` **قبل** فتح صفحة الدفع وبغضّ النظر عن نجاحها (أمر العميل يمنح الرصيد). |
| V11-07 | RLS | **High** | `20260709120000_multi_session_credits_live.sql:112-129` | `get_available_slots` يشير إلى جدول `schedules` **غير منشأ في أي migration** (النموذج DB غير كامل/مفقود). |
| V11-08 | RLS/الأمان | **High** | `20260709120000_multi_session_credits_live.sql:103-129` | سياسات select على `sessions` صحيحة، لكن `book_sessions` (سطر 131-165) لا يفحص رصيد الطالب أو مصادقة p_tutor_id قبل الإدراج؛ أي authenticated يستطيع حجز بلا رصيد. |
| V11-09 | الأمن/المنطق | **High** | `src/lib/messagingService.ts:54-59` | استعلام conversation بشرطي `.or()` متتابعين — منطق قابل للفشل عند تعدّد المتطابقات. |
| V11-10 | الاختبارات | **High** | الفرع كاملاً | لا توجد أي ملفات `*.test.*` / `*.spec.*` — يخالف معيار المراجعة 5. |
| V11-11 | الصحة/المنطق | Medium | `src/components/JoinSessionButton.tsx:44-48` | على أي خطأ RPC ينتقل لجلسة تجريبية fallback (room id) بلا تحقق — تجاوز بوابة الخصم جزئياً. |
| V11-12 | الـرصيد | Medium | `src/lib/credits.ts:214-216` | `spendForSession` دالة وهمية تعيد `'ok'` دائماً — عديمة الفائدة في الواجهة. |
| V11-13 | الوعي الانحداري | Medium | `src/lib/firebase.ts:4-10` | إعدادات Firebase افتراضية مضمّنة (keys افتراضية) داخل المصدر. |
| V11-14 | الوعي الانحداري | Medium | `src/lib/androidAuth.ts:5-7` | `ANDROID_OAUTH_REDIRECT_URI` و package name ثابتة — مخاطرة إعادة توجيه OAuth. |

### B. origin/app-tech-me-ne-v-1.1 — `360f470`

| ID | المحور | الخطورة | الملف:سطر | الوصف / الأدلة |
|----|--------|---------|-----------|----------------|
| APP-01 | المال | **Blocking** | `src/components/PackagesScreen.tsx:16-19` | شراء الباقة = `purchasePackage` يكتب **localStorage فقط** (`credits.ts:94-121`) — لا يوجد أي دفع حقيقي. |
| APP-02 | الأمن | **Blocking** | `src/lib/supabase.ts:3-4` | anon key هو `...placeholder` ومشروع `qeqgzslkgskgwtmfigmi` — لا يمكن للمستخدمين حتى تسجيل الدخول فعلياً؛ التطبيق يعمل كلياً في demo mode. |
| APP-03 | المال | **Blocking** | `supabase/migrations/...:196-214` | نفس `purchase_package` security definer بلا تحقق دفع؛ يمنح أرصدة لأي authenticated. |
| APP-04 | الأمن/المنطق | High | `src/components/JoinSessionButton.tsx:59-74` | الخصم `spendForSession` محلي بالكامل — يمكن تجاوزه من المتصفح (devtools) لأنه لا يمر عبر الخادم. |
| APP-05 | الأمن/التكوين | High | `src/lib/supabase.ts:3-6` | إنشاء client بدون خيارات `flowType/persistSession`؛ إعدادات جلسة غائبة. |
| APP-06 | الاختبارات | **High** | الفرع كاملاً | لا توجد اختبارات. |
| APP-07 | الوعي الانحداري | Medium | `src/App.tsx` / `AuthScreen.tsx` (demo roles) | تسجيل دخول تجريبي فوري بدور تختاره بنفسك — لا مصادقة حقيقية. |

### C. مشتركة بين الفرعين (cross-cutting)

| ID | المحور | الخطورة | الأدلة |
|----|--------|---------|--------|
| X-01 | RLS/المنطق | **Blocking** | `get_available_slots`/`book_sessions` يعتمدان على `schedules` غير منشأ؛ النموذج DB غير قادر على التشغيل بمعزل عن قاعدة يدوية. |
| X-02 | الاختبارات | **High** | صفر اختبارات في الفرعين (معيار 5 مكشوف). |
| X-03 | الأمن/المال | **Blocking** | لا يوجد أي webhook أو تحقق ناجح من مزوّد دفع في أي من الفرعين؛ كل ما سبق يعمل بـ "sandbox" محلي. |
| X-04 | الوعي الانحداري | Medium | لا يوجد merge-base مع main — لا يمكن تطبيق diff نظيف؛ يحتاج cherry-pick أو إعادة بناء ميزات على main. |

---

## [ORPHANS & PENDING]

- **قرار دمج محسوم**: لا. الفرعان بحاجة **تعديلات** قبل أي اعتماد؛ ليسا جاهزين للدمج كما هما.
- **اعتماد الميزات المفيدة فقط** (نقل عبر cherry-pick/إعادة كتابة على main):
  - فكرة `credit_transactions` ledger (نموذج حسابات صحيح مع `unique index credit_tx_once_per_session`).
  - فكرة `book_sessions`/`join_live_session` (قفلة زمنية + خصم idempotent) — بشرط نقل تحقق الرصيد إلى الـ RPC وإضافة webhook دفع حقيقي.
  - فكرة `exclude` constraints لمنع الحجز المزدوج.
- **ما يجب استبعاده/إعادة كتابته**:
  - أي fallback يمنح رصيداً محلياً على فشل الشبكة (V11-03).
  - مفتاح Chargily السري في الـ client (V11-02) — يجب نقله لـ Edge Function/webhook على الخادم.
  - `.env` الملتزم + admin bypass (V11-04، V11-05).
  - localStorage كطبقة بيانات أساسية في app-tech (APP-01، APP-04).
- **ملاحظات معلّقة على فريق العمل**:
  - مفاتيح Supabase/Chargily/Firebase الحالية: يُنصح بتدويرها (rotate) نظراً لتسريبها في التاريخ أو المصدر.
  - المصادقة الحقيقية لدور admin يجب أن تعتمد على claims من Supabase/خادم، لا على قيمة في localStorage.

---

## الخلاصة (التوصية الصريحة)

| الفرع | التوصية |
|-------|---------|
| `origin/v1.1` | **يحتاج تعديلات** — غنيّ بالأفكار المعمارية (ledger/RPC/constraints) لكنه غير جاهز: ثغرات Blocking (مال/تسريب مفاتيح/رفع صلاحيات). لا تُدمج كما هو. |
| `origin/app-tech-me-ne-v-1.1` | **يحتاج تعديلات جذرية** — أساساً تطبيق demo كامل يعمل على localStorage وplaceholder keys. لا يصلح كأساس للإنتاج. |
| المسار الموصى به | نقل الميزات الصالحة إلى main كـ cherry-pick/إعادة بناء (انظر ORPHANS & PENDING)، مع تدوير الأسرار، ثم إعادة المراجعة. |
