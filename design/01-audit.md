# Phase 1 — UI/UX Audit (`Teach Me`)

- **Branch:** `feat/ui-ux-redesign`
- **Dev Server:** `http://localhost:5173/`
- **Viewports Tested Live (Chrome DevTools MCP, touch enabled):** `360x800`, `390x844`, `430x932`
- **Screenshots Saved in `./design/before/`:**
  - `auth-signin-en-390x844.png`
  - `auth-signin-ar-390x844.png`
  - `auth-signin-ar-360x800.png`
  - `auth-signin-ar-430x932.png`
- **Skills Applied:** `mobile-native`, `a11y-debugging` + `chrome-devtools` MCP, `emil-design-eng`, `fontpool-typography`

---

## 1. Complete Map of Routes, Screens, Modals, Roles & States

| Role | Entry (`AppState`) | Screens / Tabs | Modals & Overlays | States Observed / Supported |
| :--- | :--- | :--- | :--- | :--- |
| **Guest / Unauthenticated** | `auth` (`AuthScreen.tsx`) | `Sign In`, `Sign Up`, `Forgot Password` (with `Student` / `Tutor` selector + `EN`/`AR`/`FR` switcher) | `SetPasswordModal` (on `PASSWORD_RECOVERY` link) | Loading (`spinner`), Error banner, Success banner, Rate-limit lockout |
| **Student** | `student-app` (`StudentApp.tsx`) | `home`, `categories`, `subjects`, `levels`, `tutors`, `tutor-profile`, `booking`, `payment`, `success`, `chat`, `dashboard`, `schedule`, `packages` (`PackagesScreen`), `credit-history` (`CreditHistoryScreen`), `meeting` (`LiveMeetingRoom`) | Review modal (`reviewTarget`), Notifications panel, Live toast (`liveToast`), `SetPasswordModal` | Loading splash, Empty lists (sessions/favorites/reviews/messages), Booking error, Review error, Dark/Light mode |
| **Tutor (Onboarding)** | `tutor-register` (`TutorRegisterScreen.tsx`) | Multi-step tutor application form (Profile, Subjects, Schedule, Video Intro via `VideoUploader`, ID/Certificates upload) | — | Loading/uploading, Validation errors, Submission error |
| **Tutor (Active)** | `tutor-dashboard` (`TutorDashboard.tsx`) | Tabs: `home` (Overview), `questions`, `schedule`, `profile`, `messages` + `LiveMeetingRoom` | `isEditingProfileModal`, `isEditingScheduleModal`, `SetPasswordModal` | Status states (`pending`, `approved`, `suspended`), Empty questions/sessions/reviews, Error/Saving states |
| **Admin** | `admin-dashboard` (`AdminDashboard.tsx`) | Tabs: `overview`, `tutors`, `sessions`, `finance` | Tutor Moderation Modal (`selectedTutor`), `SetPasswordModal` | Loading, Empty tables, Updating tutor status |

---

## 2. Global / Cross-Screen Audit (All Viewports & Roles)

| Problem | Severity | Fix |
| :--- | :---: | :--- |
| `index.html:5` sets `maximum-scale=1.0, user-scalable=no` in `<meta name="viewport">`, blocking pinch-zoom (WCAG + `mobile-native` Hard Rule #4). | **High** | Remove `maximum-scale=1.0, user-scalable=no`; keep `width=device-width, initial-scale=1.0, viewport-fit=cover` and ensure inputs use `>= 16px` font size. |
| Console error on load: `404 (Not Found)` (`msgid=10`) for missing static asset (e.g., `/favicon.ico`). | **Low** | Add a valid favicon in `public/` and reference it in `index.html`. |
| `transition-all` used **145 times** across 13 components (`StudentApp: 41`, `LiveMeetingRoom: 21`, `AdminDashboard: 20`, `TutorDashboard: 16`, `TutorRegisterScreen: 16`, etc.), animating layout properties and hurting frame budget (`emil-design-eng`). | **Medium** | Replace `transition-all` with explicit compositor/color properties (`transition-colors`, `transition-transform`, `transition-opacity`). |
| Micro-typography `text-[9px]` / `text-[10px]` / `text-[11px]` used **131 times** (`StudentApp: 48`, `AdminDashboard: 35`, `TutorDashboard: 16`, `LiveMeetingRoom: 15`), reducing legibility especially for Arabic glyphs. | **Medium** | Raise minimum UI label size to `12px` (`text-xs`) and body copy to `14px–16px` with comfortable Arabic line-height (`leading-relaxed`). |
| Default language opens as `EN` (`dir="ltr"`) even though the app title and primary audience are Arabic (`علمني - Teach Me`). | **Low** | Confirm with owner whether default initial language (when `tm_lang` is unset) should be `'ar'` (`dir="rtl"`). |
| Performance baseline (`390x844`, local dev): `domContentLoaded: 574ms`, `load: 588ms`; production bundle `index-*.js` is `~865 kB` (`239 kB` gzip) with no route/role code splitting. | **Medium** | Lazy-load role dashboards (`AdminDashboard`, `TutorDashboard`, `LiveMeetingRoom`) with `React.lazy` in a later phase (without changing logic). |

---

## 3. Screen-by-Screen Audit Tables

### Screen A: `AuthScreen` (`Sign In` / `Sign Up` / `Forgot Password`) — **Tested Live at `360x800`, `390x844`, `430x932`**

| Problem | Severity | Fix |
| :--- | :---: | :--- |
| **Active language button (`EN` / `AR`) is completely invisible** — white text `rgb(255,255,255)` on white background `rgb(255,255,255)` (1:1 contrast ratio). | **Critical** | Use solid `bg-blue-600 text-white` (or `bg-blue-50 text-blue-700 border-blue-600`) for the active language pill. |
| **RTL visual overlap on Password field (`auth-signin-ar-390x844.png`)**: eye toggle icon overlaps the right-aligned password dots `••••••••` in Arabic RTL. | **High** | Use logical positioning (`end-3`) and logical input padding (`pe-11`) instead of hardcoded `right-*` / `left-*`. |
| **Tiny touch targets (`< 44px`)**: Language buttons (`35x29`, `10px` font), Password eye button (`16x16`, no `aria-label`), `Forgot Password?` (`105x16`), `Sign In` / `Sign Up` tabs (`154x32`). | **High** | Give all interactive controls `min-h-[44px]` (and `min-w-[44px]` for icon/pill buttons) plus `aria-label` on the password visibility toggle. |
| **Orphaned form inputs (Chrome DevTools Issues `msgid=51`, `msgid=52`)**: Email & Password `<input>` elements have no `id`/`name` and are not associated with `<label htmlFor>` (`hasLabel: false`). | **High** | Add explicit `id`, `name`, `autoComplete`, and matching `<label htmlFor>` to every form input. |
| **Inputs use `14px` font size** (`fontSize: "14px"`), which causes iOS Safari auto-zoom on focus (`mobile-native`). | **Medium** | Set input text to `text-base` (`16px`) on mobile (`text-base sm:text-sm`). |
| **Missing `<h1>` semantic heading** (`h1Text: null`); brand title uses a `<div>` instead of `<h1>` (`a11y-debugging`). | **Low** | Use `<h1>` for the main brand/screen heading so screen readers have a proper landmark hierarchy. |

---

### Screen B: `StudentApp` — **Tested Live at `390x844` (`home`, `dashboard`, `schedule`, `profile`, `tutors`, `tutor-profile`, `booking`)**
- **Live Screenshots Saved in `./design/before/`:** `student-home-390x844.png`, `student-dashboard-390x844.png`, `student-schedule-390x844.png`, `student-profile-390x844.png`, `student-tutors-390x844.png`, `student-tutor-profile-390x844.png`, `student-booking-390x844.png`

| Screen | Problem | Severity | Fix |
| :--- | :--- | :---: | :--- |
| **`tutors` (All Tutors)** | **Invalid nested `<button>` inside `<button>`** (`msgid=58, 59` React hydration/DOM error): favorite/chat icon buttons (`26x26px`) are nested inside the tutor card `<button>`. | **Critical** | Convert outer tutor card to `<div role="button" tabIndex={0}>` (or separate card click target) and give favorite/chat buttons `min-w-[44px] min-h-[44px]`. |
| **`tutors` (All Tutors)** | **Untranslated English UI in Arabic RTL**: Header says `"All Tutors"` / `"tutors available 3"` (reversed numeral order), sort chips say `"Top Rated"`, `"Price"`, `"Experience"`, and filter chips mix `"Mathematics"` / `"english"` with `"كل التخصصات"`. | **High** | Localize `"All Tutors"`, `"tutors available"`, `"Top Rated"`, `"Price"`, `"Experience"` and subject labels via `i18n`. |
| **`home` / `tutors` / `tutor-profile` / `booking`** | **BiDi & RTL directional bugs**: `"أهلاً بعودتك، !mahdimerabti"` flips `!` to the wrong side; `"AM 9:00"` in `booking` flips `"AM"` before `"9:00"`; back arrows (`<-`) point left instead of right in RTL. | **High** | Wrap Latin names/times with `dir="ltr"` / `<bdi>` (`unicode-bidi: isolate`), and mirror back arrows (`rtl:rotate-180`). |
| **`schedule` (جدولي)** | **Hardcoded English weekday strip (`S M T W T F S`) with fake dates `10–16` and blue dots under `11, 13, 15`** even when the student has zero booked sessions. | **High** | Render real current-week dates localized in Arabic (`س ح ن ث ر خ ج`) and show dots only on dates with real sessions. |
| **`home` / `profile` / `tutors` / `booking`** | **Small touch targets (`< 44px`)**: Home header (`AR` `32x35`, theme `32x32`, bell `36x36`, avatar `36x36`, `انضمام` `84x35`, `عرض الكل` `19px` height), Profile (`تعديل` `52x27`, `تغيير الكلمة` `81x35`), Tutors (`26x26` icons, `27px` chips), Booking slots (`39px` height). | **High** | Enforce `min-h-[44px]` (and `min-w-[44px]` for icon buttons) across all interactive controls. |
| **`tutors` / `booking`** | **Duplicate tutor name** (`adel` / `adel`, `Mimi Mahdi` / `Mimi Mahdi`, `Dalton tshirt` / `Dalton tshirt`) and `1.500 د.ج` decimal dot formatting. | **Medium** | Show Arabic name vs English name only when different; format DZD with proper locale/separator (`1,500 د.ج`). |
| **`dashboard` / `schedule`** | **Empty states lack a primary CTA** ("أكمل حصتك الأولى..." and "لا توجد حصص قادمة بعد" have no button to browse tutors) and locked achievement badges have low contrast (`text-gray-400` on `bg-gray-50`). | **Medium** | Add a `"تصفح الأساتذة"` CTA button in empty states and darken locked badge labels (`text-slate-600`). |
| **`home` (Console)** | **Orphaned search `<input>`** (`msgid=52` missing `id`/`name`) and **CORB warning** (`msgid=57`) + missing hamza `"او"` instead of `"أو"`. | **Low** | Add `id`/`name`/`aria-label` to search input, fix `"أو"`, and inspect external asset causing CORB. |
| **`profile` (ملفي الشخصي)** | Awkward label `"تغيير الكلمة"` instead of `"تغيير كلمة المرور"`. | **Low** | Update button label to `"تغيير كلمة المرور"`. |

---

### Screen C: `TutorDashboard` — **Tested Live at `390x844` (`home`, `schedule`, `profile`) & `TutorRegisterScreen` (Source Audit)**
- **Live Screenshots Saved in `./design/before/`:** `tutor-home-390x844.png`, `tutor-schedule-390x844.png`, `tutor-profile-390x844.png`

| Screen | Problem | Severity | Fix |
| :--- | :--- | :---: | :--- |
| **`schedule` (الجدول)** | **English weekday strip (`Sun..Sat` / `S M T W T F S`) + mismatch with real availability**: `Mon` appears inactive/gray even though `"الاثنين 09:00 - 12:00 متاح"` is active right below it, and time range reverses in RTL (`12:00 - 09:00`). | **High** | Localize weekday names to Arabic (`أحد..سبت`), highlight days present in `tutorProfile.schedule`, and wrap time ranges in `dir="ltr"`. |
| **`home` (نظرة عامة)** | **Misleading label `"حصة زوم المباشرة"` / `"بدء حصة زوم مباشرة الآن"`** even though the app runs in-app Jitsi/LiveKit rooms (not Zoom), plus duplicated camera+play icons inside the green CTA button. | **Medium** | Rename to `"الحصة المباشرة"` / `"بدء حصة مباشرة الآن"` and keep a single clean icon. |
| **Header & `home`** | **Small touch targets (`< 44px`)**: `AR` (`32x35`), notifications bell (`36x36`), logout (`36x36`), and `"إضافة فيديو"` (`82x31`). | **High** | Enforce `min-w-[44px] min-h-[44px]` for icon/header buttons and `min-h-[44px]` for `"إضافة فيديو"`. |
| **Bottom Navigation** | **Visual inconsistency with `StudentApp`**: flat rectangular bar (`bg-white border-t`) instead of unified design language, and uses `min-h-screen` (`100vh` bug) in `TutorDashboard.tsx:755`. | **Medium** | Unify bottom navigation pill/surface styling with `StudentApp` and replace `min-h-screen` with `min-h-dvh`. |
| **Modals (`TutorDashboard.tsx:1330, 1522`)** | Modal close buttons (`p-1.5`) are `< 44px` and lack `aria-label` / `Escape` support; `32` combined instances of `transition-all` across `TutorDashboard` + `TutorRegisterScreen`. | **Medium** | Upgrade close buttons to `44x44` with `aria-label` and narrow transitions. |

---

### Screen D: `AdminDashboard` — **Tested Live at `390x844` (`overview`, `tutors`)**
- **Live Screenshots Saved in `./design/before/`:** `admin-overview-390x844.png`, `admin-tutors-390x844.png`

| Screen | Problem | Severity | Fix |
| :--- | :--- | :---: | :--- |
| **`overview` / `tutors`** | **Mixed untranslated English inside Arabic UI**: `"Live & Done"`, `"Database Active"`, `"OK 100%"`, `"DZD 0"`, `"APPROVED"`, and mixed subject names (`Mathematics` vs `لغة انجليزية`). | **High** | Localize all status badges and KPI labels (`مكتمل ومباشر`, `قاعدة البيانات نشطة`, `ممتاز 100%`, `0 د.ج`, `معتمد`). |
| **Root Container (`AdminDashboard.tsx:288`)** | `select-none` applied to the **entire** dashboard prevents admins from copying tutor emails, phone numbers, or session IDs. | **High** | Remove `select-none` from the root container; keep it only on buttons/tabs. |
| **Terminology & Navigation** | Inconsistent Arabic role naming across app (`المعلمون` in Admin vs `الأساتذة` / `مدرسين` in Student); header language buttons are `38x38px` (`< 44px`). | **Medium** | Standardize Arabic terminology (`الأساتذة` or `المعلمون`) and enforce `min-w-[44px] min-h-[44px]` on language pills. |
| **Layout & CSS** | Uses `min-h-screen` and `font-cairo` (inconsistent with `IBM Plex Sans Arabic`), plus `35` instances of `text-[9px|10px|11px]` and `20` instances of `transition-all`. | **Medium** | Use `min-h-dvh`, unified `font-sans`, minimum `12px` labels, and targeted transitions. |

---

### Screen E: `SetPasswordModal` & `LiveMeetingRoom` — **Source Audit (Could Not Open Live Without Sign-In)**

| Problem | Severity | Fix |
| :--- | :---: | :--- |
| `SetPasswordModal.tsx:97` hardcodes close button to `right-4` instead of `end-4` (wrong corner in RTL) and uses `transition-all`. | **Medium** | Switch to `end-4`, `min-w-[44px] min-h-[44px]`, and `aria-label`. |
| `LiveMeetingRoom.tsx` has `21` instances of `transition-all` and `15` instances of `text-[9px|10px|11px]`. | **Low** | Replace `transition-all` and raise control labels to `>= 12px`. |

---

## 4. Screens Opened Live vs Remaining Source-Only Screens

- **Opened & Audited Live (`390x844` / `360x800` / `430x932`):**
  - `AuthScreen` (`EN` + `AR` at `360x800`, `390x844`, `430x932`)
  - `StudentApp` (`home`, `dashboard`, `schedule`, `profile`, `tutors`, `tutor-profile`, `booking`)
  - `TutorDashboard` (`home`, `schedule`, `profile`)
  - `AdminDashboard` (`overview`, `tutors`)
- **Remaining Screens Audited via Source Only (not navigated live):**
  - `StudentApp`: `chat`, `payment`, `success`, `packages`, `credit-history`, `meeting` (`LiveMeetingRoom`)
  - `TutorRegisterScreen` (onboarding form), `TutorDashboard` (`questions`, `messages`, edit modals)
  - `AdminDashboard` (`sessions`, `finance`, Tutor Moderation Modal)
  - `SetPasswordModal` (requires password recovery flow)
