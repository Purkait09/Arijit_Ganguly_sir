# Design research: Arijit Ganguly Sir website

**Prepared:** 24 Nov 2026
**Method:** pages were fetched directly from this build environment. Only what was actually retrieved is described here; nothing is reconstructed from memory.

## 1. What could and could not be studied

| Source | Result | What this means |
|---|---|---|
| GOV.UK Design System: Error summary | ✅ Fetched (HTTP 200) | Rules applied to every form; see §3 |
| GOV.UK Design System: Error message | ✅ Fetched (HTTP 200) | Rules applied to every form; see §3 |
| Typewolf: "Google Fonts" recommendations page | ✅ Fetched (HTTP 200) | See §2 |
| Typewolf: `/newsreader` | ❌ HTTP 404 (no such page) | No dedicated Newsreader page exists at that address |
| SiteInspire | ❌ HTTP 429 (rate-limited automated access) | Not studied |
| Land-book | ❌ HTTP 403 (automated access refused) | Not studied |
| Awwwards | ❌ Connection refused before any response | Not studied |

These galleries refuse automated access. Imitating a browser to get around that was not attempted, because it would circumvent the sites' own access controls.

**As a result, the requested study of 3–5 complete reference websites has *not* been done.** This document does not pretend otherwise.

To complete it, either:
- send 3–5 links you like (or screenshots) from those galleries, and they will be studied and added here; or
- review the galleries yourself with the checklist in §5, and the findings will be incorporated.

## 2. Typography: what the fetched sources say

From Typewolf's Google Fonts recommendations page, fetched today:
- **Newsreader** appears in the author's list of "newer releases that are really great", alongside Instrument Serif, Literata and DM Serif Text. It is listed as not yet featured with in-use examples on Typewolf.
- **DM Sans** is ranked first in the page's list of Google Fonts, described as "available in nine weights with matching italics".

**Decision:** keep **Newsreader** for display headings and **DM Sans** for body text and interface.
- Newsreader is a text-oriented serif with optical sizes, so it suits an editorial and academic voice.
- DM Sans has low-to-moderate contrast, open apertures and a large x-height, so it stays readable at 15–18 px on phones.
- **Noto Sans Bengali** (Bengali subset only) is installed for any Bengali copy. It downloads only when Bengali text marked `lang="bn"` appears.

Typewolf confirms that both fonts are well regarded, but it does **not** provide a tested Newsreader + DM Sans pairing example. The pairing rests on the contrast principle: a serif for headings, a humanist geometric sans for text.

## 3. Forms: GOV.UK Design System rules adopted

These are quoted or paraphrased from the fetched pages and implemented in `components/public/EnquiryForm.tsx` and `components/admin/ActionForm.tsx`.

| GOV.UK rule | Implementation |
|---|---|
| "Always show an error summary when there is a validation error, even if there's only one." | A summary box appears at the top of the form on any error |
| Include the heading "There is a problem" | Used verbatim |
| Move keyboard focus to the error summary | Focus moves to the summary after a failed submission |
| "Link to each of the answers that have validation errors"; link to the first radio for radio questions | Each item is a link that focuses its field, or the first radio of a radio group |
| The summary and inline messages must use identical wording | Both are rendered from the same message |
| Put the message after the question/hint, with a red border; screen readers hear a hidden "Error:" prefix | Inline message, terracotta-red left border, visually hidden "Error:" |
| "Do not clear any form fields when showing the Error message component" | Entered values are returned and restored |
| Avoid "please", "sorry", "valid/invalid", "forbidden", "oops"; describe what went wrong and how to fix it | Public messages rewritten (e.g. "Enter a 10-digit mobile number, like 98300 12345"; "Confirm that you have read how these details will be used") |
| Don't use error messages for problems the user can't fix | Rate-limit and server errors are stated as plain status with an alternative (call or WhatsApp), not as field errors |

## 4. Principles behind the visual direction

The gallery study could not be done, so the brief's three directions are applied as principles, each tied to concrete code:

| Direction | Principle | Where it lives |
|---|---|---|
| Editorial academic | Serif display type, a large but restrained scale, generous measure (~68ch), numbered section markers, quotations and timelines instead of cards | `styles/tokens.css` (type scale), `SectionMarker`, `Credentials` timeline |
| Swiss minimalism | One 1160 px container, a 4/7-column `split` grid used consistently, an 8-point spacing scale, hairline rules instead of boxes | `.split`, `.section-head`, `--s-*` tokens |
| Heritage institutional | Restrained palette (paper dominant, slate for weight, terracotta under 5%), formal copy, real photography only | Tokens; the photo slots show labelled placeholders, never stock |
| Meaningful asymmetry | Hero 7:5, programmes 6:5 split between "School" (quiet list) and "Beyond school" (framed NEET and undergraduate) | `Hero`, `ProgrammesIndex` |
| Different layouts for different information | Table for batches, timeline for credentials, numbered list for the method, a band for the 24 years, accordion for FAQs | Components under `components/public` |

**Rejected:**
- gradients and glows
- glassmorphism
- repeated three-card rows
- counters
- parallax
- autoplay
- decorative icons (icons appear only inside call, WhatsApp, email and directions buttons)
- stock or AI imagery of the educator

## 5. Checklist for completing the reference study (for whoever reviews the galleries)

For each site, record:
1. The URL and the date viewed.
2. Navigation: the number of items, and the labels.
3. Hero: how much is above the fold, and whether a photo or type leads.
4. Type: the families, the heading-to-body ratio, the measure.
5. Grid: the number of columns, and how asymmetry is used.
6. Photography: crop, colour grade, captions.
7. Where contact and enquiry actions sit.
8. One idea to adopt, and one to reject, for this site.

## 6. December 2026 redesign: "off-white mono"

**References studied:** premotio.com, arcmarumo.com and chandebootcamp.com, sent by the site owner. Each was loaded in a real browser and captured down its full length. What was taken from them is a set of principles. No layout, asset or text was copied.

| Principle seen in the references | How it is applied here | Where |
|---|---|---|
| One tight grotesk at very large sizes, against very small supporting copy (premotio) | Inter Tight (OFL, self-hosted). Display up to 10rem at -0.055em, with 15 px bold copy blocks beneath | `styles/public-tokens.css`, `.hh` |
| Headline split across the width: one phrase left, the next right-aligned | "Understanding first." on the left, "Excellence follows." on the right | `HomeHero.tsx` |
| Near-monochrome palette with one accent (premotio, Arc) | Off-white `#F3F2EE`, near-black `#111`, greys, and signal orange `#FF4D1A` only for dots, marks and hover | tokens |
| Mono metadata rows and a live clock (Arc) | `[ Academic Tuition ]` · Est. 24 yrs · Dakshineswar · IST clock | hero and footer (`[data-clock]`) |
| Pill-shaped controls | Floating pill navigation, pill buttons, pill tags and numbered pill markers | `Header.tsx`, `.btn`, `.pills`, `.marker-n` |
| A scroll-highlighted list (premotio) | The programme index: an arrow follows the scroll, the active title goes dark and its details and drawing appear | `ProgrammeScroller.tsx` |
| Near-black closing scene and oversized footer wordmark (Arc, Chande) | Closing call to action and footer on `#0E0E0E`, with "Arijit Ganguly" across the full width | `EnquiryCTA.tsx`, `Footer.tsx` |

**The abstract element is original to this site: five realistic 3D models** of the subjects that are taught. They replaced the earlier line drawings in December 2026, after the owner found the drawings looked odd on a phone.

| Subject | Model | Materials |
|---|---|---|
| Physics | Atom: nucleus of 6 protons and 6 neutrons, three orbits at 0°/120°/240°, travelling electrons | Orange glossy protons, white ceramic neutrons, chrome orbits, graphite electrons |
| Chemistry | Benzene, C6H6, ball-and-stick with alternating double bonds | Graphite carbons, ceramic hydrogens, chrome bonds, an orange aromatic ring |
| Biology | DNA double helix with base pairs | Ceramic and graphite backbones, chrome nodes, a few orange base pairs |
| Mathematics | Saddle surface z = x² − y² with grid lines and a moving point and normal | Glossy ceramic surface, dark grid, orange point |
| Computer | Microprocessor: package, 40 pins, 45° traces, glowing die | Black glossy package, chrome pins and traces, orange die |

**How they are made:**
- All five are procedural three.js geometry (`scripts/models/engine.js`), lit with physically based materials, studio-style environment reflections and a soft contact shadow. Nothing is AI-generated.
- `npm run build:models` bundles the engine, with three.js 0.187.0, into `public/models-engine.js` (145 KB gzipped).
- `npm run build:posters` renders the transparent WebP posters in `public/models/` with the same code.

**How they load:**
- Every model ships as a poster image first.
- `public/models.js` fetches the engine only after the page has loaded, and upgrades a model to live 3D only when it is near the screen. The live models slowly rotate, follow the scroll, and can be dragged sideways; vertical swipes still scroll the page.
- The posters stay in place with reduced motion, Save-Data on, low memory (2 GB or less), no WebGL, or JavaScript off.
- The hero cycles through all five subjects. The programme index shows the model for the active programme.

**Rules kept:**
- no gradients, glows or glassmorphism
- no three-card rows
- no decorative icons; icons appear only on Call, WhatsApp and map actions
- no stock or AI imagery; the real portrait only
- no invented statistics or reviews
- one accent, under 5% of any screen
- every animation has a job, and all of them stop under reduced motion
- the largest paint on a throttled phone stays under 2.5 s (measured: 0.8 s with the 3D models)

The admin panel keeps the original "Academic Editorial" tokens. The new tokens are scoped to `.public-shell`.
