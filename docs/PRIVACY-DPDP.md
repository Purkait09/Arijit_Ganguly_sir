# Privacy design: Digital Personal Data Protection Act, 2023 and DPDP Rules, 2025

> **Check which provisions are in force on the actual launch date.** The Rules come into force in phases.
> The policy text at `/privacy` is a **draft for legal review**. Until it has been reviewed, Settings shows it as not reviewed and Launch readiness flags it.

| Requirement | Implementation |
|---|---|
| **Notice** | `/privacy` covers what is collected, why, how long it is kept, who processes it, the rights available, and grievance contact. The enquiry form links to it next to the submit button. |
| **Purpose limitation and data minimisation** | The form asks only for the student's name, class, subject, one contact number, preferred mode and an optional message. It does not ask for date of birth, address, identity documents, photographs or health information. Student records follow the same rule, and the form says so. |
| **Recording that the notice was read** | Each enquiry stores the notice version shown, plus when the visitor confirmed they had read how their details are used. |
| **Separate marketing consent** | "Let me know about new batches" is an optional, unticked checkbox, stored separately with a timestamp. It can be withdrawn through Data requests. |
| **Children** | Enquiries about students under 18 must be sent by a parent or guardian, and the form records who sent each one. Children's data is used only for tuition: no tracking, profiling or targeted advertising. *Legal adviser to confirm whether additional verifiable-consent steps apply.* |
| **Access, correction and erasure rights** | Admin → Data requests is the log of requests. Correction is done on the enquiry or student record. **Erase personal details** anonymises the record but keeps the reference and history for accountability. Every action is audited. |
| **Retention** | A daily cron job deletes spam after 30 days and closed enquiries after 24 months. Both periods are configurable in Settings. Expired sessions, tokens and rate-limit records are purged automatically. |
| **Security safeguards** | MFA on every account, least-privilege roles, RLS, encryption in transit (HSTS) and at rest (Supabase disk encryption, AES-GCM for TOTP secrets), encrypted backups, an audit log and PII-free analytics. See SECURITY.md. |
| **Restricted exports** | Only owners and admins can export CSV. Admins get a limited set of columns, and every export is audited. |
| **Data processors** | Vercel (hosting), Supabase (database and storage, Mumbai region), Resend (email) and Google Analytics (only with consent, no personal data). Record a data processing agreement with each provider. |
| **Breach response** | If personal data is breached, notify the Data Protection Board and the affected people as the Rules require. Keep audit logs to support any investigation. |
| **Grievance contact** | Add a named person and contact details to `/privacy` before launch (the placeholder is shown in development). |
