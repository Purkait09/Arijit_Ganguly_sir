# Google Search, Search Console and Business Profile

Rankings cannot be guaranteed. They depend on relevance, distance, prominence and competition. What this project does is make the site accurate, fast, crawlable and clearly connected to a real local business.

## Implemented in the code

**Titles and descriptions**
- Every page has a unique title and description from the brief (`lib/seo/meta.ts`).
- `[AREA]` comes from Content → Centre identity. Until it is set, the "in [AREA]" phrase is left out rather than shown literally.
- Editors can override a page's title or description under Content → Search titles & descriptions.

**Page metadata**
- Every page has a canonical URL, Open Graph and Twitter tags, and an original 1200×630 social image (`opengraph-image.tsx`).
- Every page has exactly one H1.
- There is no meta keywords tag.

**Structured data**
- WebSite, Person and EducationalOrganization appear on every page.
- `LocalBusiness` is included now that the confirmed street address exists. The four programmes are listed as `Course` offers, with no prices. `postalCode` and `geo` are still omitted, because the PIN code and map pin are not yet confirmed.
- A BreadcrumbList appears on every inner page, and Article on notes.
- Nothing is invented: no coordinates, opening hours, ratings, reviews or FAQ markup. Do not add review markup for your own business.

**Crawling and indexing**
- `sitemap.xml` lists only canonical public URLs. Notes appear only once published.
- `robots.txt` disallows `/admin` and `/api` in production as housekeeping only; the real protection is authentication plus `X-Robots-Tag: noindex`.
- Every non-production host sends `noindex` and a robots.txt that disallows everything.

**Other**
- `/notes` returns 404 until a reviewed article exists, so there are no thin or empty pages.
- Mobile and desktop serve identical content.

## Google Search Console

**Status: Blocked** until the domain is live.

1. Add a **Domain property** and verify it with the DNS TXT record (see DEPLOYMENT.md).
2. Submit `https://<domain>/sitemap.xml`.
3. Use URL Inspection on `/`, `/about`, `/classes` and `/contact`, and request indexing.
4. Check these monthly:
   - Pages (indexing)
   - Core Web Vitals (field data appears once traffic exists)
   - Manual actions
   - Security issues
   - Performance → queries, to see which searches find the site
5. Validate structured data with the [Rich Results Test](https://search.google.com/test/rich-results) and the [Schema Markup Validator](https://validator.schema.org).

## Google Business Profile

**Status: Blocked**, pending a decision on eligibility. A profile is only allowed if the centre has a face-to-face location with staffed hours.

- **Name:** the real-world name only, e.g. "Arijit Ganguly Sir Tuition" if that is what the signboard says. Don't add keywords such as "Best Physics Tuition Kolkata".
- **Category:** "Tutoring service" as the primary category. Add secondary categories only if accurate.
- **Address, phone and hours:** exactly the same as on the website. Choose a service area only if Sir genuinely travels.
- **Website:** set it to the canonical homepage.
- **Photos:** the same genuine photographs as the site: exterior, classroom and Sir.
- **Description:** factual — qualifications, years of teaching, and the classes and subjects actually offered.
- **Reviews:** after a student completes a term, ask politely and without incentives. Reply to every review. Never buy reviews, swap them, or write them for others.
- **Local authority:** list the business only on genuine directories and school or community pages that are relevant, with consistent name, address and phone. Don't buy links.

## Keyword map

These are **target phrases, not claims about search volume or guaranteed rankings**. Each one is used naturally, once or twice, on the page that genuinely answers it.

| Category | Target search | Page |
|---|---|---|
| Brand | Arijit Ganguly Sir | Home, About |
| Local tuition | Tuition classes in Dakshineswar | Home (title + description), Contact |
| School | Class 6 to 10 tuition in Dakshineswar | `/programmes#school` (Classes VI – X) |
| Higher secondary | Class 11 Biology tuition · Class 12 Biology tuition | `/programmes#higher-secondary` |
| Medical entrance | NEET coaching in Dakshineswar | `/neet` (title: "NEET Preparation in Dakshineswar") |
| Computer | Computer Science tuition in Dakshineswar | `/programmes#undergraduate`, Home |
| Undergraduate | BCA tuition in Kolkata · B.Tech Computer Science tuition · B.Sc Computer Science tuition | `/programmes#undergraduate` |

**Page titles** (from `lib/seo/meta.ts`; editors can override them under Content → Search titles & descriptions):

| Page | Title |
|---|---|
| Home | Arijit Ganguly Sir \| Tuition & NEET Coaching in Dakshineswar |
| About | About Arijit Ganguly Sir \| 24 Years of Teaching Experience |
| Programmes | School & College Tuition \| Arijit Ganguly Sir |
| NEET | NEET Preparation in Dakshineswar \| Arijit Ganguly Sir |
| Contact | Contact Arijit Ganguly Sir \| Dakshineswar |
| Teaching | Teaching Approach \| Arijit Ganguly Sir |

**Rules for adding pages:**
- Create a separate page for a class or subject (for example "BCA tuition") only when it has substantial, original, confirmed content: syllabus coverage, batch details, and what makes the teaching specific. A page that only repeats this one isn't enough.
- **Do not** create near-identical pages for each neighbourhood, such as "tuition in Baranagar" or "tuition in Belgharia".
