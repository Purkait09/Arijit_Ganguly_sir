# Information required from the owner before launch

Everything in this list shows as a "To confirm" placeholder in development and staging, and is **hidden in production**. The admin dashboard's **Launch readiness** panel tracks it live. Do not launch until every item is real and verified.

## Teaching (Admin → Classes / Batches / FAQs)

- [x] Programmes and subjects: Classes VI–X (Physics, Chemistry, Biology, Mathematics, Computer), Classes XI–XII (Biology, Computer), a dedicated NEET batch (Biology-focused), and undergraduate (B.Tech., B.Sc., BCA, Computer Science)
- [ ] Undergraduate: exact subjects and semester coverage for each degree
- [ ] Boards covered (ICSE, ISC, CBSE, WBBSE…). Board is optional per class and stays empty until confirmed.
- [ ] Teaching language
- [ ] Online, offline or both
- [ ] Individual or group tuition, and batch sizes
- [ ] Batch days and timings, start dates and current availability
- [ ] Fee structure, or "shared on enquiry"
- [ ] Trial class policy
- [ ] Review the 7 starter FAQs (Admin → FAQs). They were written only from facts already confirmed (programmes, subjects, NEET batch, college tuition, address, phone, how enquiries work); fees, timings and boards are answered "shared on enquiry". Edit, add or unpublish any of them; the starter set is never re-inserted once FAQs exist (`db/migrations/0004_default_faqs.sql`).
- [ ] Approval of the **teaching approach** wording (Content → Teaching approach → tick "confirmed"). **Until then, the section and the Teaching Approach page are hidden on the live site.**

## Centre and contact (Admin → Content → Centre identity / Contact details)

- [ ] Official centre name (if any), exactly as on the signboard
- [x] Area: Dakshineswar
- [x] Street address: 10/12 R.K.P. Deb Road, May Dibas Pally, Dakshineswar, South Dumdum
- [ ] PIN code
- [x] Landmark: beside the Military Gate fruit vendor
- [x] Phone and WhatsApp: +91 85838 28715
- [ ] Contact hours
- [ ] **Exact Google Maps pin** (an embed link from the verified pin, not from the written landmark) and the Business Profile link
- [ ] Public email address (e.g. hello@domain)

## Sir's background (Admin → Content → Qualifications / Biography)

- [ ] M.Sc. subject, university and year, exactly as on the certificate
- [ ] Confirmation of the B.Ed. (BSAEU, formerly WBUTTEPA) and PGD (Jadavpur University) details as written
- [ ] NICED role, department or area, and dates. Also confirm the name to use for the institute: NICED is believed to have been renamed under ICMR, so check.
- [ ] Teaching career timeline: institutions and years
- [ ] A short biography and a paragraph on learning, in Sir's own words

## Photographs (Admin → Photographs, then Content → Photographs)

- [x] Portrait of Sir (supplied; cropped to remove the camera watermark, metadata removed, bundled as the default)
- [ ] Teaching environment
- [ ] Sir explaining a concept
- [ ] Handwritten notes
- [ ] Books and materials
- [ ] Centre exterior (if applicable)

Real photographs only. Get written consent for any identifiable student.

## Evidence (only if genuine)

- [ ] Testimonials, with written consent and the attribution wording agreed
- [ ] Examination results, only with year, examination, context and consent. There is no module for these yet, deliberately.

## Legal

- [ ] Legal review of `/privacy` and `/terms`, then tick "legally reviewed" in Settings
- [ ] Named grievance contact for the privacy policy
- [ ] Data processing agreements with Vercel, Supabase and Resend

## Accounts and infrastructure (see DEPLOYMENT.md)

- [ ] Domain name
- [ ] Vercel Pro account
- [ ] Two Supabase Pro projects (staging and production), both in **Mumbai**
- [ ] Resend (or another transactional email) account, with domain DNS verified
- [ ] Object storage for off-site backups (R2 or S3) and an offline `age` key pair
- [ ] GA4 property (optional)
- [ ] Cloudflare Turnstile keys (optional)
- [ ] Search Console access, and a Business Profile if eligible

## Design research

- [ ] 3–5 reference websites you like (links or screenshots). The galleries block automated access; see `docs/DESIGN-RESEARCH.md`.
