# Research — Teach Me market remaster

Date: 2026-11-27

## Method and limitations

The web search integration returned HTTP 402 (no quota), so references were fetched directly with
`webfetch` from the products' public home pages. The pages below were actually retrieved and read;
nothing here is recalled from memory. GitHub search was unavailable for the same reason. No reference
brand's visual assets, copy or code were copied — only product principles were extracted.

## Reference 1 — Wyzant (https://www.wyzant.com/)

Observed on the public home page:

- Positioning is outcome-led: "Real-world results", 12+ million lessons, 3+ million students, 4.9 average rating, 4 million 5-star reviews, 65,000 expert tutors, 300+ subjects.
- A **Good Fit Guarantee**: "The right fit, or it's free" — first hour with a new tutor is guaranteed.
- A three-step mental model: choose tutor → share goals → book lesson.
- Testimonials are **specific and verifiable in shape**: name, number of lessons, subject, and a concrete outcome ("went from a D to B in one quarter", "score of 7.5 on my first IELTS test").
- Dense subject and location taxonomies for SEO and discovery.
- Separate tutor application route, tutor hiring safety tips, security and privacy pages.

Borrow:
- Guarantee/risk-reversal as a first-class product feature, not footer copy.
- Reviews must capture subject, lesson count and outcome — not just a star.
- Distinct "apply to tutor" funnel with vetting and safety language.

Reject:
- US-centric SAT/AP taxonomy and university-name status signalling; irrelevant to Algerian L3/Master students.
- Unverifiable marketing numbers on our homepage before we actually have them.

## Reference 2 — italki (https://www.italki.com/)

Observed on the public home page:

- "Start real learning, see clear progress" — progress framing, not feature listing.
- "No subscriptions. Choose your own schedule", pay-as-you-go, tutors set their own prices.
- Two tutor tiers: **Professional teacher** (proven experience/qualifications) vs **Community tutor** (passionate, informal). Profiles display price, rating, lesson count and teaches-language.
- Three modes: 1-on-1, group class, and a free community; plus "Instant Lesson" for impulsive booking.
- Learning tools beyond lessons: assessment, podcasts, articles, topics, prompts, quizzes, community.
- Referral program and gift cards for growth; teacher code of conduct.

Borrow:
- Tutor tiers with explicit criteria — a trust signal that costs nothing to explain.
- Pay-as-you-go + cart/booking (matches our existing checkout model) instead of forcing subscriptions.
- Free community/practice surface and self-assessment as retention hooks.
- Referral loop already exists in our code; make it a first-class, explained flow.

Reject:
- Language-learning-only scope and 150-language taxonomy.
- Group classes/instant lessons as launch scope — defer until the core 1-on-1 booking loop is reliable.

## Reference 3 — Tutor.com (https://www.tutor.com/)

Observed on the public home page:

- Institution-facing positioning with measurable outcomes: 98% glad institution offers it, 94% say it helps grades, from 2025 post-session learner surveys — **with a stated source and date**.
- 4,000+ rigorously vetted and trained experts, 250+ subjects, on-demand 24/7 tutoring.
- Post-session surveys feed a real-time analytics/insights story for partners.
- Case study with challenge → solution → measured result, linked to a PDF.
- Clear segmentation: K–12, higher education, libraries, employee benefits, military.

Borrow:
- Post-session feedback loop that produces both a tutor quality signal and platform analytics.
- Outcome language tied to *measured* data, with a date/source — never invented metrics.
- Vetting as an explicit, explained process.

Reject:
- Institution/B2B-first model and US military/library segments for our launch.
- 24/7 on-demand guarantee we cannot staff.

## Market constraints specific to this product

- Audience: Algerian students (secondary + L3/Master) and independent tutors; Arabic, French and English all matter.
- Payment reality: CCP / BaridiMob / Chargily, amounts in DZD; transparent fees and receipts matter more than card UX.
- Devices: mobile-first, often constrained bandwidth — PWA, small bundles, lazy routes are requirements, not extras.
- Trust: learner safety, tutor verification, clear cancellation/refund rules, and readable policies must be visible before payment.

## Conclusions carried into the spec

1. Compete on **trust + outcome clarity**, not on feature count: verified tutors, guarantee, specific reviews with lesson counts.
2. Keep the **pay-as-you-go cart/booking** model; do not introduce subscriptions.
3. Make **post-session feedback** the backbone of quality, reviews and analytics.
4. Ship a **bilingual, RTL-correct, mobile-first** shell with local payment clarity.
5. Defer group classes, instant lessons, live community and B2B segments until the core loop is verified.
6. Never display unverified numbers; seed demo data must be visibly demo data.
