# COLLECTION_STRATEGY.md

# Job Finder — Job Collection Strategy

## 1. Overview

Dokumen ini mendefinisikan strategi pengumpulan lowongan pekerjaan dari berbagai platform yang digunakan oleh Job Finder.

Target platforms:

1. LinkedIn
2. Glints
3. Indeed
4. Remote OK
5. We Work Remotely
6. Wellfound

Tujuan utama sistem adalah mengumpulkan lowongan secara otomatis, menormalisasi data, mendeteksi duplikasi, dan menyimpan hasilnya ke IndexedDB.

### 1.1 Core Principles

1. Gunakan metode integrasi yang resmi, publik, dan diizinkan oleh masing-masing platform.
2. Prioritaskan API resmi dan public feeds.
3. Jangan mengasumsikan setiap platform menyediakan API publik.
4. Jangan melakukan scraping yang melanggar Terms of Service.
5. Jangan bypass CAPTCHA, login, authentication, rate limits, atau anti-bot protection.
6. Jangan menyimpan username, password, cookies, atau session tokens pengguna.
7. Kegagalan satu sumber tidak boleh menghentikan sumber lainnya.
8. Semua lowongan harus melewati proses normalisasi dan deduplikasi.
9. Setiap lowongan harus mempertahankan informasi sumber dan URL asli.
10. Pengguna harus dapat membuka halaman lowongan asli untuk melamar.

### 1.2 Collection Architecture

Job Finder menggunakan adapter-based collection architecture.

Setiap platform memiliki adapter terpisah yang bertanggung jawab mengambil data dan mengubahnya ke format internal.

```text
Collection Manager
       |
       v
Source Adapter Registry
       |
       +-------------------+
       |         |         |
       v         v         v
    RemoteOK    WWR     LinkedIn
    Adapter   Adapter   Adapter
       |         |         |
       +---------+---------+
                 |
                 v
          Raw Job Records
                 |
                 v
           Normalization
                 |
                 v
            Validation
                 |
                 v
           Deduplication
                 |
                 v
          IndexedDB / Dexie
                 |
                 v
           Matching Engine
```

---

## 2. Platform Integration Assessment

Tidak semua platform dapat diintegrasikan dengan tingkat kemudahan yang sama.

Gunakan assessment berikut sebagai baseline implementasi MVP.

| Platform         | Preferred Method                          | MVP Status     |
| ---------------- | ----------------------------------------- | -------------- |
| Remote OK        | Public JSON API                           | Supported      |
| We Work Remotely | Public RSS Feed                           | Supported      |
| LinkedIn         | Official authorized integration only      | Restricted     |
| Indeed           | Approved API or authorized integration    | Restricted     |
| Glints           | Approved public integration, if available | Restricted     |
| Wellfound        | Authorized integration, if available      | Restricted     |
| Jobicy           | Public JSON API                           | Supported      |
| Arbeitnow        | Public JSON API                           | Supported      |
| Remotive         | Public JSON API                           | Supported      |
| Himalayas        | Public JSON API via server relay          | Supported      |
| Working Nomads   | Undocumented JSON, no CORS                | Rejected (D25) |

Status `Restricted` berarti adapter tidak boleh melakukan scraping secara otomatis tanpa dasar izin yang jelas.

Jangan menganggap status tersebut sebagai bukti bahwa platform tidak memiliki API atau integrasi privat. Periksa dokumentasi dan persyaratan terbaru sebelum mengimplementasikan integrasi.

### 2.1 Source Status

Gunakan status berikut:

```ts
export type SourceStatus = 'ACTIVE' | 'PAUSED' | 'UNAVAILABLE' | 'ERROR';
```

Interpretasi:

- `ACTIVE`: Sumber dapat digunakan.
- `PAUSED`: Pengguna menonaktifkan sumber.
- `UNAVAILABLE`: Tidak ada metode integrasi yang layak dan diizinkan.
- `ERROR`: Sumber mengalami masalah sementara atau konfigurasi bermasalah.

Status integrasi harus dibedakan dari status proses collection.

## 2.2 Implementation Status (verified 2026-11-27)

Verified against the live endpoints from a real Chromium browser (no proxy):

| Source           | Endpoint                                                  | CORS                             | Result                                           |
| ---------------- | --------------------------------------------------------- | -------------------------------- | ------------------------------------------------ |
| Remote OK        | `https://remoteok.com/api`                                | `Access-Control-Allow-Origin: *` | Collected, no errors                             |
| We Work Remotely | `https://weworkremotely.com/remote-jobs.rss`              | `Access-Control-Allow-Origin: *` | Collected, no errors                             |
| Jobicy           | `https://jobicy.com/api/jobs?count=100`                   | `Access-Control-Allow-Origin: *` | Collected, no errors (2026-12-01)                |
| Arbeitnow        | `https://www.arbeitnow.com/api/job-board-api`             | `Access-Control-Allow-Origin: *` | Collected, no errors (2026-12-01)                |
| Remotive         | `https://remotive.com/api/remote-jobs`                    | `Access-Control-Allow-Origin: *` | Collected, no errors (2026-12-01)                |
| Himalayas        | `/api/feeds/himalayas` → `https://himalayas.app/jobs/api` | None; same-origin relay          | Collected, no errors (2026-12-01, local preview) |
| Greenhouse       | `https://boards-api.greenhouse.io/v1/boards/{token}/jobs` | `Access-Control-Allow-Origin: *` | Collected, no errors (2026-12-01, local preview) |
| Lever            | `https://api.lever.co/v0/postings/{site}?mode=json`       | `Access-Control-Allow-Origin: *` | Collected, no errors (2026-12-01, local preview) |
| Ashby            | `https://api.ashbyhq.com/posting-api/job-board/{name}`    | `Access-Control-Allow-Origin: *` | Collected, no errors (2026-12-01, local preview) |

Implementation decisions (code: `src/lib/features/collect-jobs/`):

- **Remote OK:** the first array element is a legal notice and is skipped. `salary_min`/`salary_max` are integers in yearly USD; `0` means not given. `applicationUrl` is the Remote OK listing URL, to satisfy the link-back requirement. `tags` are categories, not skills: skills are detected from tags, title and description with the shared skill vocabulary.
- **We Work Remotely:** `<title>` is `Company: Role`; items without that separator are rejected instead of guessed. The feed adds `<region>`, `<type>`, `<category>`, `<skills>` and `<expires_at>`, which are mapped to location, employment type, raw data, skills and `expiresAt`.
- Neither feed supports server-side search, so keywords, locations and `maxResults` are applied locally after collection. Worldwide listings match every location filter.
- Raw data is stored without the description, which is already stored on the job.
- **Deduplication:** source + external ID (or source + original URL), then canonical URL. The company + title + location key merges only listings from _different_ sources, and only when a location is known. Merging links the source to the existing job and leaves the existing data unchanged.
- **Run statistics:** "created" counts new jobs, "updated" counts known listings whose content changed, and "duplicates skipped" counts listings that were already stored, either unchanged from the same source or found from another source.
- **Retries:** within a run, a recoverable failure (network, timeout, HTTP 5xx, 429) is retried twice with exponential backoff and jitter, honouring `Retry-After` up to 30 seconds. Each request times out after 20 seconds. A browser reports CORS, DNS and offline failures identically, so they all appear as `NETWORK_ERROR`.
- **Scheduling:** collection runs every 30 minutes by default (configurable, stored in localStorage). It is checked at startup, on `visibilitychange`, `focus` and `online`, and every minute while the tab is visible. Only one run can be active at a time (an in-tab flag plus the Web Locks API across tabs). A run left `RUNNING` by a closed tab is closed as `CANCELLED`.

---

## 3. Source Adapter Contract

Setiap adapter harus mengikuti kontrak yang sama.

### 3.1 Interface

```ts
export interface JobSourceAdapter {
	sourceId: string;

	getStatus(): Promise<SourceStatus>;

	collect(options: CollectionOptions): Promise<CollectionResult>;
}
```

Supporting types:

```ts
export interface CollectionOptions {
	keywords: string[];
	locations: string[];
	maxResults?: number;
	signal?: AbortSignal;
}

export interface CollectionResult {
	sourceId: string;

	status: 'COMPLETED' | 'PARTIAL' | 'FAILED';

	jobs: NormalizedJobInput[];

	statistics: {
		jobsFound: number;
		jobsAccepted: number;
		duplicatesDetected: number;
	};

	errors: CollectionErrorInput[];
}

export interface NormalizedJobInput {
	externalId?: string;

	title: string;
	company: string;
	description: string;

	location: {
		city?: string;
		region?: string;
		country?: string;
		isWorldwide?: boolean;
		raw?: string;
	};

	workMode: WorkMode;
	employmentType: EmploymentType;
	experienceLevel: ExperienceLevel;

	salary?: {
		min?: number;
		max?: number;
		currency?: string;
		period: SalaryPeriod;
		isEstimated: boolean;
	};

	requirements: {
		skills: string[];
		qualifications: string[];
	};

	applicationUrl: string;

	postedAt?: string;

	sourceId: string;
	sourceUrl: string;

	rawData: Record<string, unknown>;
}
```

Catatan:

- `NormalizedJobInput` adalah bentuk data hasil adapter sebelum dibuat menjadi entitas `Job`.
- Adapter harus memvalidasi raw data sebelum menghasilkan output.
- Adapter tidak boleh langsung menulis ke database.
- Database persistence dikelola oleh Collection Manager.
- Gunakan `AbortSignal` untuk mendukung pembatalan proses.

### 3.2 Adapter Responsibilities

Setiap adapter bertanggung jawab untuk:

1. Mengakses sumber melalui metode yang diizinkan.
2. Mengambil data lowongan.
3. Memvalidasi respons.
4. Memetakan field sumber ke struktur internal.
5. Mempertahankan external ID jika tersedia.
6. Mempertahankan original URL.
7. Menghasilkan normalized job input.
8. Melaporkan error tanpa menghentikan sumber lain.

### 3.3 Adapter Restrictions

Adapter dilarang:

- Melakukan login otomatis.
- Mengambil atau menggunakan session cookies.
- Bypass CAPTCHA.
- Bypass rate limits.
- Menggunakan proxy untuk menghindari pembatasan akses.
- Mengakses endpoint internal yang tidak diizinkan.
- Mengirim aplikasi pekerjaan secara otomatis.
- Mengubah atau memalsukan identitas pengguna.
- Mengambil data profil pribadi kandidat lain.
- Mengumpulkan data yang tidak relevan dengan lowongan.

---

## 4. Platform-Specific Strategies

## 4.1 Remote OK

<badge color="success">MVP supported</badge>

Preferred integration: Public JSON API.

Remote OK menyediakan public JSON feed untuk lowongan remote.

Official endpoint:

```text
https://remoteok.com/api
```

RSS endpoint:

```text
https://remoteok.com/remote-jobs.rss
```

API dapat digunakan tanpa authentication berdasarkan dokumentasi FAQ resmi Remote OK.

### Collection Method

1. Fetch public JSON endpoint.
2. Parse JSON response.
3. Identifikasi record pekerjaan.
4. Validasi required fields.
5. Map data ke NormalizedJobInput.
6. Simpan original URL dan attribution.
7. Kirim hasil ke Collection Manager.

### Suggested Adapter

```text
remoteok/
├── adapter.ts
├── client.ts
├── mapper.ts
├── schema.ts
└── index.ts
```

### Field Mapping

| Remote OK   | Internal Field               |
| ----------- | ---------------------------- |
| id          | externalId                   |
| position    | title                        |
| company     | company                      |
| description | description                  |
| location    | location.raw                 |
| tags        | requirements.skills          |
| url         | applicationUrl               |
| date        | postedAt                     |
| slug        | source identifier, if needed |

Catatan:

- Mapping aktual harus diverifikasi berdasarkan respons API.
- Jangan mengasumsikan seluruh field selalu tersedia.
- Salary hanya diisi jika tersedia dan dapat dinormalisasi.
- Jangan menyimpulkan worldwide eligibility hanya karena job berlabel remote.

### Filtering

Filtering dapat dilakukan secara lokal berdasarkan:

- Search keywords
- Job title
- Tags
- Location
- Employment type jika tersedia
- Job preferences

Gunakan tag query parameter yang didukung dokumentasi jika sesuai.

### Attribution

Setiap job harus menyimpan:

- Source: Remote OK
- Original job URL
- External ID jika tersedia

Ikuti ketentuan atribusi dan link back dari Remote OK.

---

## 4.2 We Work Remotely

<badge color="success">MVP supported</badge>

Preferred integration: Public RSS Feed.

We Work Remotely menyediakan public RSS feed yang dapat digunakan untuk membaca lowongan.

Official feeds:

```text
https://weworkremotely.com/remote-jobs.rss
```

Category feeds:

```text
https://weworkremotely.com/categories/remote-customer-support-jobs.rss

https://weworkremotely.com/categories/remote-product-jobs.rss

https://weworkremotely.com/categories/remote-full-stack-programming-jobs.rss

https://weworkremotely.com/categories/remote-back-end-programming-jobs.rss

https://weworkremotely.com/categories/remote-front-end-programming-jobs.rss

https://weworkremotely.com/categories/remote-programming-jobs.rss

https://weworkremotely.com/categories/remote-design-jobs.rss

https://weworkremotely.com/categories/remote-devops-sysadmin-jobs.rss
```

### Collection Method

1. Fetch public RSS feed.
2. Parse XML.
3. Extract RSS items.
4. Map RSS fields to internal job structure.
5. Validate required data.
6. Preserve original job link.
7. Send results to Collection Manager.

### Suggested Adapter

```text
weworkremotely/
├── adapter.ts
├── client.ts
├── rss-parser.ts
├── mapper.ts
├── schema.ts
└── index.ts
```

### Field Mapping

| RSS Field   | Internal Field                           |
| ----------- | ---------------------------------------- |
| guid        | externalId                               |
| title       | title                                    |
| description | description                              |
| link        | applicationUrl                           |
| pubDate     | postedAt                                 |
| category    | requirements.skills or category metadata |

Catatan:

- RSS structure dapat berubah.
- Gunakan RSS parser yang aman.
- Jangan menggunakan regex sebagai satu-satunya XML parser.
- Jangan menganggap category sebagai skill yang wajib.
- Jika company tidak dapat dipisahkan dari title, gunakan parsing yang konservatif dan tandai data yang belum pasti.

### Category Strategy

MVP dapat menggunakan satu general feed terlebih dahulu.

Category feeds dapat ditambahkan sebagai konfigurasi lanjutan untuk mengurangi data yang tidak relevan.

### Attribution

Setiap lowongan harus:

- Menampilkan We Work Remotely sebagai sumber.
- Menyediakan link ke postingan asli.
- Tidak mempublikasikan ulang seluruh konten postingan tanpa izin yang sesuai.

Ikuti persyaratan attribution dari We Work Remotely.

---

## 4.3 LinkedIn

<badge color="warning">Restricted</badge>

LinkedIn tidak boleh diintegrasikan menggunakan unauthorized scraping.

Official references:

- User Agreement: https://www.linkedin.com/legal/user-agreement
- Prohibited Software and Extensions: https://www.linkedin.com/help/linkedin/answer/a1341387/prohibited-software-and-extensions
- API Terms: https://developer.linkedin.com/legal

LinkedIn melarang penggunaan crawler, scraper, browser plugins, dan metode otomatis yang tidak diizinkan untuk mengambil konten layanan.

### MVP Strategy

Untuk MVP:

- Jangan melakukan automated scraping.
- Jangan menggunakan browser automation untuk mengambil hasil pencarian.
- Jangan meminta LinkedIn credentials pengguna.
- Jangan menyimpan cookies atau session tokens.
- Sediakan external search link jika memungkinkan.
- Sediakan opsi manual import yang dilakukan pengguna.

Contoh external search URL:

```text
https://www.linkedin.com/jobs/search/
```

### Future Integration

Integrasi otomatis hanya boleh dipertimbangkan jika:

- Tersedia API yang relevan.
- Penggunaan API secara eksplisit diizinkan.
- Aplikasi memperoleh authorization yang diperlukan.
- Penggunaan dan penyimpanan konten sesuai ketentuan LinkedIn.

Jangan menganggap API LinkedIn untuk fitur lain otomatis memberikan izin mengambil job search results.

### Adapter Behavior

```ts
export class LinkedInAdapter {
	async getStatus(): Promise<SourceStatus> {
		return 'UNAVAILABLE';
	}

	async collect(): Promise<CollectionResult> {
		return {
			sourceId: 'linkedin',
			status: 'FAILED',
			jobs: [],
			statistics: {
				jobsFound: 0,
				jobsAccepted: 0,
				duplicatesDetected: 0
			},
			errors: [
				{
					message: 'No authorized automated collection method is configured.',
					recoverable: false
				}
			]
		};
	}
}
```

Implementasi final harus menggunakan error model internal yang sudah disepakati.

`UNAVAILABLE` berarti integrasi otomatis tidak tersedia, bukan bahwa LinkedIn sedang mengalami gangguan.

---

## 4.4 Indeed

<badge color="warning">Restricted</badge>

Indeed memiliki program dan dokumentasi integrasi untuk developer dan partner.

Official developer reference:

https://docs.indeed.com/legal-terms/developer-agreement-third-party

### MVP Strategy

Untuk MVP:

- Jangan melakukan unauthorized scraping.
- Jangan menggunakan endpoint internal yang tidak didokumentasikan.
- Jangan bypass authentication atau rate limits.
- Jangan menyimpan atau mendistribusikan data Indeed di luar izin integrasi.
- Sediakan external search link.
- Sediakan manual import jika pengguna memiliki akses ke data lowongan yang boleh digunakan.

External search URL:

```text
https://www.indeed.com/
```

### Future Integration

Evaluasi kemungkinan integrasi resmi berdasarkan:

- API availability
- Partner eligibility
- Approved use case
- Data retention requirements
- Attribution requirements
- Usage restrictions

Indeed API tidak boleh diasumsikan bebas digunakan hanya karena dokumentasinya tersedia.

Jika akses resmi tidak tersedia, tetap gunakan status `UNAVAILABLE`.

---

## 4.5 Glints

<badge color="warning">Restricted</badge>

MVP tidak boleh mengasumsikan Glints menyediakan public job search API yang dapat digunakan secara bebas.

### MVP Strategy

- Jangan melakukan unauthorized scraping.
- Jangan mengotomatisasi login.
- Jangan mengambil session cookies.
- Jangan mengakses endpoint internal tanpa authorization.
- Sediakan external search link.
- Sediakan manual import sebagai alternatif.

External search URL:

```text
https://glints.com/
```

### Future Integration

Sebelum membuat adapter otomatis:

1. Cari dokumentasi API resmi.
2. Periksa ketentuan penggunaan data.
3. Verifikasi bahwa job listing retrieval diperbolehkan.
4. Periksa apakah perlu partnership atau approval.
5. Tentukan batas penyimpanan dan atribusi data.

Jika belum ada metode yang memenuhi persyaratan tersebut, jangan mengimplementasikan scraper sebagai pengganti API.

---

## 4.6 Wellfound

<badge color="warning">Restricted</badge>

Wellfound menyediakan platform pencarian pekerjaan dan memiliki ketentuan penggunaan yang membatasi automated harvesting dan scraping tanpa izin.

Official references:

- General Terms: https://wellfound.com/terms
- Jobs Terms: https://wellfound.com/terms/jobs

### MVP Strategy

- Jangan melakukan unauthorized scraping.
- Jangan menggunakan browser automation untuk mengumpulkan job listings.
- Jangan mengambil data dari halaman yang membutuhkan authentication.
- Jangan menyimpan konten yang tidak diizinkan untuk disimpan.
- Sediakan external search link.
- Sediakan manual import sebagai alternatif.

External search URL:

```text
https://wellfound.com/jobs
```

### Future Integration

Integrasi otomatis hanya dapat ditambahkan setelah terdapat metode yang secara eksplisit diizinkan.

Jika tidak tersedia, tandai sumber sebagai `UNAVAILABLE`.

---

## 4.7 Jobicy, Arbeitnow and Remotive (M15)

Verified on 2026-12-01 from Chromium against the production build and its CSP (§2.2). Decisions: `TASKS.md` D18–D21. Code: `src/lib/features/collect-jobs/lib/adapters/`.

**Minimum interval per source (D19):** `SourceDefinition.minIntervalMinutes`. After every attempt, failed ones included, the collection manager sets `nextCollectionAt`; until then the source is skipped (reported as "Skipped: collected recently", health unchanged). When every requested source is waiting, a manual run explains when it can run again and the scheduler does not start a run.

### Jobicy

- Endpoint: `https://jobicy.com/api/jobs` (the older `/api/v2/remote-jobs` is legacy). CORS: `Access-Control-Allow-Origin: *`.
- Parameters: `count` (1–100), `cursor`, `geo`, `industry`, `tag`, `level`, `type`. Only the last 7 days are returned.
- Terms: credit Jobicy as the source, send apply links to the Jobicy job page, mark closed jobs unavailable, start an automated pass at most once per hour. Storing and caching is allowed with credit.
- Implementation: one request per run with `count=100`; minimum interval 60 minutes; `expiryDate` becomes `expiresAt`; `jobLevel` gives the experience level ("Any" falls back to the title); structured salary with `yearly`/`monthly`/`hourly`/`daily` periods; a reversed range drops the salary, not the listing.

### Arbeitnow

- Endpoint: `https://www.arbeitnow.com/api/job-board-api`. CORS: `Access-Control-Allow-Origin: *`. Response header `x-ratelimit-limit: 50`.
- Documented parameter: `visa_sponsorship`. Pagination via `links.next`.
- Terms: commercial use of the API needs a paid agreement; a personal, non-commercial app may use the free API. No attribution rule is published; the listing URL is still used for applying.
- Content: mostly on-site jobs in Germany, often in German; `location` is a city only. Disabled by default; the country is not inferred.
- Implementation: page 1 only per run; minimum interval 60 minutes; `remote: false` maps to work mode `UNKNOWN` (it covers hybrid too); job types in English, German and French have their own mapping, e.g. "unbefristeter arbeitsvertrag" (permanent) is not read as a contract. Listings also come from the Netherlands, France, Switzerland and the UK.

### Remotive

- Endpoint: `https://remotive.com/api/remote-jobs`. CORS: `Access-Control-Allow-Origin: *`.
- Parameters: `category`, `company_name`, `search`, `limit`.
- Terms: link back to the Remotive URL and name Remotive as the source; about 4 requests a day, more than 2 per minute are blocked; jobs are delayed 24 hours; do not resubmit jobs to other job sites.
- Content: the free feed returned 15 jobs on 2026-12-01.
- Implementation: one request per run without retries (more than 2 requests a minute are blocked); minimum interval 6 hours; `tags` used as skills; `publication_date` has no time zone and is read as UTC; free-text `salary` parsed only for plain dollar amounts (`$57K - $67K`, `$14/hour`), with period `UNKNOWN` when none is stated.

## 4.8 Himalayas through the Job Feed Relay (M16)

Himalayas and Working Nomads answer requests but send no `Access-Control-Allow-Origin` header. Verified 2026-12-01: the same request succeeds from Node.js (which ignores CORS) and fails in Chromium with "blocked by CORS policy". Himalayas' own documentation says to call it "from your backend, a serverless function, or a build step". Decisions: `TASKS.md` D22–D25.

### Job feed relay

- Code: `netlify/functions/job-feed.ts`, route `/api/feeds/:source`, web-standard `Request → Response`. The same handler runs as a Netlify Function and inside `vite dev`/`vite preview` (plugin in `vite.config.ts`).
- Not an open proxy: only `himalayas` is served; anything else returns 404 without contacting any site. Upstream URLs and parameters are hard-coded; client query parameters are ignored. GET and HEAD only.
- No user data: the browser sends no keywords, CV or profile data; filtering stays local.
- Errors: upstream timeout 15 s, 5 MB limit, invalid JSON or shape → 502, 429 passed through with `Retry-After`; errors are never cached (`Cache-Control: no-store`).
- Caching and freshness: successful responses carry `Netlify-CDN-Cache-Control: public, durable, max-age=1800`; browsers always revalidate. Himalayas caches its own responses "for an hour or more", so listings are at most about 1.5 hours old and Himalayas receives at most two walks per hour for all users. Locally there is no CDN cache; the per-source minimum interval (60 minutes) limits requests.
- Deployment: CI deploys with `--functions netlify/functions`; tests live outside that folder because every file in it becomes a function.

### Himalayas

- Endpoint: `https://himalayas.app/jobs/api`, `limit` max 20, paged with `cursor`/`nextCursor` ("repeat until a response has no nextCursor"); `offset` is deprecated and not used.
- The relay reads up to 5 pages (100 newest jobs) per call and de-duplicates by `guid`.
- Terms (Terms and Conditions for API Users, checked 2026-12-01): personal and commercial use allowed without asking; "Every Apply action for a job from Himalayas must use the applicationLink supplied by the API"; clearly identify Himalayas as the source with a visible link; show jobs only in your own app, never pass them to other job boards, Google Jobs or LinkedIn Jobs; cache where possible and "remove jobs once they expire".
- Mapping: `applicationLink` is stored unchanged as `applicationUrl` (tracking parameters included); `guid` (the Himalayas job page) is the external ID and the "View original listing on Himalayas" link; empty `locationRestrictions` means worldwide, a single entry is that country; `seniority` gives the experience level; `categories` feed skill detection; `pubDate`/`expiryDate` are Unix seconds.
- Expired jobs are hidden from Discover by default and never recommended; saved and applied jobs stay visible (D24).

### Working Nomads: not integrated (D25)

`https://www.workingnomads.com/api/exposed_jobs/` is undocumented (36 jobs on 2026-12-01), no API terms exist, and the site terms forbid using the service "to build a competitive product or service". The user rejected the integration on 2026-12-01.

## 4.9 Company Job Boards: Greenhouse, Lever, Ashby (M17)

Each API returns the open jobs of **one company**, so these sources hold a list of companies chosen by the user (`configuration.companies`, at most 25, D27–D28). The board name ("token") is the path segment of the company's public board: `job-boards.greenhouse.io/{name}`, `jobs.lever.co/{name}`, `jobs.ashbyhq.com/{name}`. Code: `src/lib/features/collect-jobs/lib/adapters/{company-boards,greenhouse,lever,ashby}*.ts`; URLs in `SOURCE_CATALOG[slug].companyBoard`.

- **Terms:** none of the three publishes API terms or rate limits (checked 2026-12-01). Greenhouse: "build careers pages", "Requests may be rate limited". Lever: "designed to help you create a job site"; published postings "may be scraped by third parties"; send applicants to the Lever page. Ashby: data for "your careers page"; `isListed: false` means "only available via direct link". The conservative reading: one company at a time, at most one pass per hour per source, apply links to the provider-hosted page (D28, D30).
- **Lever and CORS:** Lever's README lists cross-origin requests as unsupported, but the API sends `Access-Control-Allow-Origin: *` and Chromium read it from the app origin on 2026-12-01. If that changes, Lever fails with `NETWORK_ERROR` and is not relayed (D31).
- **Adding a company:** the token must match `^[A-Za-z0-9][A-Za-z0-9._-]*$` and is URL-encoded. One request checks that the board exists (404 → "no public job board named …"). A source cannot be turned on without a company and is not collected while its list is empty. Removing a company keeps its collected jobs.
- **Collection:** companies are requested sequentially. A failing company makes the run `PARTIAL` with the company named in the error; `FAILED` only when every company fails. A 429 stops the remaining companies of that source for the run. Keywords, locations and limits are applied locally.
- **Greenhouse:** `content` is escaped HTML and is unescaped before sanitizing; company name from `company_name`, otherwise the user's name; no work-mode or employment field, so work mode comes from the location text only and employment type stays unknown; `first_published` (fallback `updated_at`) is the posted date; `absolute_url` is the apply link.
- **Lever:** description = `description` + titled `lists` + `additional`; `workplaceType` gives the work mode; `categories.commitment` the employment type ("Permanent" stays unknown); `salaryRange` with `per-year-salary` etc.; `createdAt` is in milliseconds; `hostedUrl` is the apply link.
- **Ashby:** postings with `isListed: false` are skipped (D29); location = `location` + `secondaryLocations`; `workplaceType` (`Remote`, `Hybrid`, `OnSite`), falling back to `isRemote`; `employmentType` (`FullTime`, `Intern`, …); salary from the `Salary` summary component only when `shouldDisplayCompensationOnJobPostings` is true; `jobUrl` is the apply link. A board can be ~3 MB; the description is not duplicated into raw data.
- **Not integrated:** SmartRecruiters (list endpoint has no description, needing one request per job), Workable (no working per-company endpoint found).

## 5. Source Configuration

Setiap sumber harus memiliki konfigurasi sendiri.

Contoh:

```ts
export interface SourceConfiguration {
	sourceId: string;

	isEnabled: boolean;

	status: SourceStatus;

	searchKeywords: string[];

	locations: string[];

	maxResults?: number;

	lastCollectedAt?: string;

	nextCollectionAt?: string;

	lastError?: string;
}
```

### Default Source Configuration

| Source           | Enabled by Default | Collection Method           |
| ---------------- | ------------------ | --------------------------- |
| Remote OK        | Yes                | JSON                        |
| We Work Remotely | Yes                | RSS                         |
| LinkedIn         | No                 | Authorized integration only |
| Indeed           | No                 | Authorized integration only |
| Glints           | No                 | Authorized integration only |
| Wellfound        | No                 | Authorized integration only |

Jangan mengaktifkan sumber restricted sebagai sumber otomatis sampai integrasi yang sah tersedia.

### User Controls

Pengguna dapat:

- Enable / disable source.
- Mengubah keywords.
- Mengubah lokasi pencarian.
- Mengatur maximum results jika didukung.
- Menjalankan collection secara manual.
- Melihat status sumber.
- Melihat waktu collection terakhir.
- Melihat error.

---

## 6. Collection Scheduling

MVP menggunakan browser-based scheduling.

Karena aplikasi merupakan local-first web application tanpa dedicated backend, proses collection hanya dapat berjalan ketika aplikasi aktif.

### 6.1 Scheduling Rules

Default interval yang diusulkan:

| Collection Type               | Interval            |
| ----------------------------- | ------------------- |
| Automatic collection          | Every 30 minutes    |
| Manual collection             | On demand           |
| Retry after temporary failure | Exponential backoff |
| Full refresh                  | On demand           |

Interval tersebut merupakan konfigurasi awal, bukan jaminan bahwa semua sumber akan diperiksa tepat pada waktu tersebut.

### 6.2 Browser Limitations

Browser tidak menjamin JavaScript berjalan ketika:

- Tab ditutup.
- Browser ditutup.
- Device sleep.
- Browser melakukan throttling pada background tabs.
- Operating system menghentikan proses browser.

Karena itu:

- Jangan menjanjikan continuous background collection.
- Jangan menggunakan `setInterval` sebagai satu-satunya scheduler.
- Simpan `lastCollectedAt`.
- Periksa jadwal ketika aplikasi kembali aktif.
- Jalankan collection jika interval sudah terlewati.

### 6.3 Recommended Scheduler

```text
Application Startup
       |
       v
Load Source Configuration
       |
       v
Check Last Collection Time
       |
       v
Is Collection Due?
       |
    +--+--+
    |     |
   Yes    No
    |     |
    v     v
Start   Wait for
Run     Next Event
    |
    v
Persist Results
```

Gunakan:

- `visibilitychange`
- `focus`
- Application startup
- Manual refresh

Jangan membuat multiple concurrent collection runs untuk sumber yang sama.

---

## 7. Collection Manager

Collection Manager mengatur seluruh proses collection.

### Responsibilities

1. Load enabled sources.
2. Check source availability.
3. Create CollectionRun.
4. Execute adapters.
5. Handle source failures independently.
6. Validate adapter output.
7. Normalize jobs.
8. Detect duplicates.
9. Persist records.
10. Update statistics.
11. Finalize CollectionRun.

### Pseudocode

```ts
async function collectAllJobs() {
	const sources = await getEnabledSources();

	const run = await createCollectionRun(sources);

	const results = await Promise.allSettled(sources.map((source) => collectFromSource(source)));

	for (const result of results) {
		if (result.status === 'fulfilled') {
			await processCollectionResult(result.value);
		} else {
			await recordCollectionFailure(result.reason);
		}
	}

	await finalizeCollectionRun(run.id);
}
```

Catatan:

- `Promise.allSettled` digunakan agar kegagalan satu adapter tidak membatalkan seluruh proses.
- Implementasi final harus membatasi concurrency.
- Jangan memulai collection baru jika proses sebelumnya masih berjalan untuk sumber yang sama.
- Gunakan Dexie transactions untuk operasi persistence yang saling terkait.
- Jangan menganggap fulfilled promise selalu berarti collection berhasil; periksa status masing-masing result.

---

## 8. Normalization Pipeline

Semua hasil adapter harus melalui proses normalisasi.

```text
Raw Data
   |
   v
Schema Validation
   |
   v
Field Mapping
   |
   v
Text Normalization
   |
   v
Location Normalization
   |
   v
Employment Type Mapping
   |
   v
Skill Normalization
   |
   v
URL Normalization
   |
   v
Normalized Job
```

### 8.1 Required Fields

Minimal:

- Title
- Company
- Application URL
- Source ID

Jika field wajib tidak tersedia:

- Tolak record jika tidak dapat diidentifikasi secara aman.
- Catat alasan penolakan.
- Jangan membuat job palsu dengan placeholder yang terlihat seperti data asli.

### 8.2 Optional Fields

Field berikut boleh kosong:

- Description
- Location
- Salary
- Experience level
- Skills
- Posted date
- Employment type

Gunakan `UNKNOWN` atau `undefined` sesuai kontrak `DATA_MODEL.md`.

### 8.3 Description Processing

- Simpan deskripsi yang relevan.
- Hilangkan HTML yang tidak diperlukan jika melakukan sanitization.
- Pertahankan teks yang penting untuk persyaratan pekerjaan.
- Jangan mengeksekusi HTML atau script dari sumber eksternal.
- Jangan menganggap seluruh HTML aman.

---

## 9. Deduplication

Deduplication harus mengikuti aturan dalam `DATA_MODEL.md`.

### 9.1 Priority

Urutan deteksi:

1. Same source ID + external ID.
2. Same canonical application URL.
3. Same normalized company + title + location.
4. Similarity candidate detection.

### 9.2 Duplicate Handling

Jika lowongan merupakan duplicate:

- Jangan membuat Job baru.
- Buat atau perbarui JobSourceRecord.
- Hubungkan record ke Job yang sudah ada.
- Perbarui `sourceIds`.
- Perbarui `sourceRecordIds`.
- Perbarui `lastCollectedAt`.
- Pertahankan user status dan application history.

### 9.3 Cross-source Duplicates

Contoh:

```text
LinkedIn:
Frontend Developer — ABC Company

Remote OK:
Frontend Developer — ABC Company

We Work Remotely:
Frontend Developer — ABC Company
```

Jika ketiganya terbukti merupakan lowongan yang sama, simpan satu Job dengan tiga JobSourceRecord.

Jangan menggabungkan dua posisi hanya berdasarkan judul yang sama.

### 9.4 Duplicate Uncertainty

Jika sistem hanya mendeteksi kemiripan:

- Jangan langsung menggabungkan record.
- Tandai sebagai potential duplicate.
- Biarkan sistem mempertahankan kedua record sampai ada bukti yang lebih kuat.

---

## 10. Data Persistence

Setelah proses normalisasi dan deduplikasi, data disimpan ke IndexedDB.

### Persistence Flow

```text
Normalized Job
      |
      v
Find Existing Job
      |
   +--+--+
   |     |
 Found  Not Found
   |     |
   v     v
Update  Create
Existing New Job
   |     |
   +--+--+
      |
      v
Save Source Record
      |
      v
Update Collection Statistics
```

### Persistence Rules

1. Gunakan Dexie untuk seluruh persistence.
2. Gunakan transaction untuk operasi multi-table.
3. Jangan menimpa user-controlled fields.
4. Jangan menghapus job hanya karena tidak muncul dalam satu collection run.
5. Jangan menghapus application records.
6. Simpan source provenance.
7. Update timestamps secara konsisten.

### User-Controlled Fields

Field berikut tidak boleh ditimpa oleh adapter:

- `status`
- Application notes
- Application events
- User-created tags jika ditambahkan
- User-specific metadata

---

## 11. Error Handling

Setiap source harus memiliki error handling sendiri.

### Error Categories

```ts
export type CollectionErrorCode =
	| 'NETWORK_ERROR'
	| 'TIMEOUT'
	| 'HTTP_ERROR'
	| 'RATE_LIMITED'
	| 'CORS_BLOCKED'
	| 'INVALID_RESPONSE'
	| 'VALIDATION_ERROR'
	| 'SOURCE_UNAVAILABLE'
	| 'PERMISSION_DENIED'
	| 'UNKNOWN_ERROR';
```

### Error Handling Rules

| Error              | Behavior                                                       |
| ------------------ | -------------------------------------------------------------- |
| Network error      | Retry with backoff                                             |
| Timeout            | Retry with backoff                                             |
| HTTP 429           | Respect Retry-After and back off                               |
| HTTP 5xx           | Retry with backoff                                             |
| HTTP 4xx           | Inspect configuration; avoid blind retry                       |
| CORS blocked       | Mark integration as unavailable in current browser environment |
| Invalid response   | Record error and skip affected data                            |
| Validation error   | Reject invalid record                                          |
| Permission denied  | Stop and mark source unavailable                               |
| Source unavailable | Do not retry automatically until configuration changes         |

Jangan melakukan retry terus-menerus.

### Exponential Backoff

Contoh:

```ts
function getRetryDelay(attempt: number): number {
	const baseDelay = 30_000;
	const maxDelay = 30 * 60_000;

	return Math.min(baseDelay * 2 ** attempt, maxDelay);
}
```

Tambahkan jitter pada implementasi final agar retry tidak terjadi serentak.

Hormati `Retry-After` jika diberikan oleh server.

---

## 12. CORS and Browser Constraints

Karena Job Finder merupakan aplikasi client-side, cross-origin requests dapat dibatasi oleh CORS.

Contoh:

```ts
const response = await fetch('https://remoteok.com/api');
```

Request hanya dapat dibaca JavaScript browser jika server mengizinkan origin aplikasi melalui CORS.

### Rules

- Jangan menganggap public API otomatis mendukung browser CORS.
- Jangan menggunakan public CORS proxy sebagai solusi permanen.
- Jangan mencoba mengakali CORS melalui browser flags.
- Jika endpoint tidak dapat diakses dari browser, catat keterbatasannya.
- Evaluasi penggunaan backend atau worker resmi yang memiliki dasar akses yang sah.
- Implemented (M16): a same-origin relay function for documented public APIs that send no CORS header (§4.8). It is not a public CORS proxy: sources and upstream URLs are fixed.

### Future Infrastructure

Jika kebutuhan collection berkembang, pertimbangkan:

```text
Netlify (static)
      |
      v
Frontend Application
      |
      v
Authorized Collection Service
      |
      +----------------+
      |                |
      v                v
 Public API        Public RSS
      |                |
      +----------------+
               |
               v
        Normalization
               |
               v
        Frontend Sync
               |
               v
           IndexedDB
```

Backend atau worker tidak boleh digunakan untuk menghindari pembatasan platform. Infrastruktur tambahan hanya digunakan untuk metode integrasi yang diizinkan.

---

## 13. Collection History

Setiap proses collection harus menghasilkan CollectionRun.

Simpan informasi:

- Started time
- Completed time
- Sources processed
- Successful sources
- Failed sources
- Jobs found
- Jobs created
- Jobs updated
- Duplicates skipped
- Errors

### Collection Status

| Status    | Meaning                                    |
| --------- | ------------------------------------------ |
| RUNNING   | Process is running                         |
| COMPLETED | All enabled sources completed successfully |
| PARTIAL   | Some sources completed and others failed   |
| FAILED    | No source completed successfully           |
| CANCELLED | User cancelled the process                 |

Jangan menampilkan `COMPLETED` jika ada sumber aktif yang gagal diproses.

---

## 14. Source Health Monitoring

Setiap source harus memiliki health information.

Contoh:

```ts
export interface SourceHealth {
	sourceId: string;

	status: SourceStatus;

	lastSuccessfulRun?: string;

	lastFailedRun?: string;

	consecutiveFailures: number;

	lastError?: string;

	averageDurationMs?: number;
}
```

Health status digunakan untuk:

- Menampilkan sumber yang bermasalah.
- Menentukan kapan retry diperbolehkan.
- Menampilkan riwayat kegagalan.
- Membantu debugging.

Jangan menganggap sumber sehat hanya karena request HTTP berhasil. Validasi juga isi respons.

---

## 15. Performance Strategy

Untuk menjaga aplikasi tetap responsif:

- Gunakan batas maximum results.
- Gunakan concurrency limit.
- Hindari collection semua sumber secara bersamaan tanpa kontrol.
- Gunakan bulk insert/update melalui Dexie.
- Jangan membaca seluruh database untuk setiap record.
- Gunakan indexes untuk pencarian duplicate.
- Batasi ukuran raw data.
- Hindari menyimpan response HTML besar jika tidak diperlukan.
- Jangan memproses seluruh job secara sinkron di main thread jika jumlahnya besar.

Untuk proses yang berat, pertimbangkan Web Worker hanya jika benar-benar diperlukan.

---

## 16. Security and Privacy

Collection Engine harus menjaga keamanan data.

### Requirements

1. Jangan menyimpan API credentials di frontend.
2. Jangan menyimpan session cookies.
3. Jangan meminta password platform eksternal.
4. Jangan mengambil data pribadi kandidat lain.
5. Jangan mengakses authenticated content tanpa izin.
6. Jangan mengeksekusi HTML dari job descriptions.
7. Validasi URL sebelum menampilkannya sebagai external link.
8. Jangan mengizinkan `javascript:` atau skema URL berbahaya.
9. Jangan mengirim Candidate Profile ke source platforms.
10. Jangan mengirim data pribadi ke AI provider tanpa persetujuan pengguna.

### External Links

Gunakan link ke halaman lowongan asli.

Jika membuka link di tab baru, gunakan konfigurasi keamanan yang sesuai seperti `noopener` dan `noreferrer`.

---

## 17. Collection User Experience

### 17.1 Sources Page

Halaman Sources harus menampilkan:

- Source name
- Integration method
- Availability status
- Enabled / disabled
- Last collected
- Last successful collection
- Last error
- Collection statistics

### 17.2 Collection Controls

Pengguna dapat:

- Start collection.
- Cancel collection.
- Enable source.
- Disable source.
- Edit keywords.
- Edit locations.
- Retry failed source.
- View collection history.

### 17.3 Progress Display

Contoh:

```text
Collecting jobs...

Remote OK           Completed
We Work Remotely    Collecting
LinkedIn            Unavailable
Indeed              Unavailable
Glints              Unavailable
Wellfound           Unavailable

Jobs found: 42
Jobs created: 31
Duplicates: 11
```

Jangan menampilkan sumber `Unavailable` seolah-olah sedang diproses.

---

## 18. MVP Implementation Roadmap

### Phase 1 — Collection Foundation

- Source Adapter interface.
- Adapter registry.
- Collection Manager.
- CollectionRun tracking.
- Error handling.
- Normalization pipeline.
- Dexie persistence.

### Phase 2 — Supported Public Sources

- Remote OK JSON adapter.
- We Work Remotely RSS adapter.
- Source configuration.
- Manual collection.
- Automatic collection while app is active.
- Deduplication.

### Phase 3 — Collection Management

- Sources page.
- Collection history.
- Source health.
- Retry strategy.
- Progress indicators.
- User-controlled scheduling.

### Phase 4 — Restricted Platform Integration

Evaluate:

- LinkedIn
- Indeed
- Glints
- Wellfound

Only implement automatic adapters when a suitable authorized integration method has been verified.

Otherwise:

- Keep the source visible.
- Mark automatic collection unavailable.
- Provide an external search link.
- Consider user-initiated manual import.

### Phase 5 — Infrastructure Expansion

Only if necessary:

- Authorized collection worker.
- Server-side scheduling.
- Persistent background collection.
- Cross-device synchronization.

These are outside the initial local-first MVP.

---

## 19. Testing Requirements

### Adapter Tests

- Valid API response.
- Valid RSS response.
- Missing optional fields.
- Invalid response.
- HTTP error.
- Network error.
- Timeout.
- Empty result.
- Malformed records.

### Collection Manager Tests

- Multiple sources execute independently.
- One source failure does not stop other sources.
- CollectionRun is created.
- CollectionRun receives final status.
- Cancel collection.
- Concurrency limits.
- Retry behavior.

### Normalization Tests

- Title normalization.
- Company normalization.
- Location normalization.
- Employment type mapping.
- Work mode mapping.
- Salary parsing.
- Date parsing.
- URL validation.

### Deduplication Tests

- Same external ID.
- Same canonical URL.
- Same job from multiple platforms.
- Similar but different jobs.
- Existing user status preserved.
- Existing application data preserved.

### Browser Integration Tests

- CORS blocked.
- Tab visibility changes.
- Application startup.
- Manual refresh.
- Browser offline.
- Browser returns online.

Use mocked network responses for automated tests. Do not depend on live job boards during regular unit tests.

---

## 20. Implementation Rules for Claude Code

Claude Code wajib mengikuti aturan berikut:

1. Gunakan adapter-based architecture.
2. Jangan menggabungkan seluruh source logic dalam satu file.
3. Implementasikan Remote OK dan We Work Remotely sebagai sumber otomatis MVP.
4. Jangan mengimplementasikan unauthorized scraping untuk LinkedIn.
5. Jangan mengimplementasikan unauthorized scraping untuk Indeed.
6. Jangan mengimplementasikan unauthorized scraping untuk Glints.
7. Jangan mengimplementasikan unauthorized scraping untuk Wellfound.
8. Jangan mengasumsikan API publik tersedia tanpa verifikasi.
9. Jangan menggunakan browser automation untuk bypass platform restrictions.
10. Gunakan Zod untuk validasi external data.
11. Gunakan Collection Manager untuk mengatur seluruh proses.
12. Gunakan Dexie untuk persistence.
13. Gunakan CollectionRun untuk tracking.
14. Isolasi error antar-source.
15. Gunakan deduplication rules dari `DATA_MODEL.md`.
16. Pertahankan source provenance.
17. Jangan menimpa user-controlled fields.
18. Jangan menjalankan collection terus-menerus ketika aplikasi ditutup.
19. Jangan menggunakan public CORS proxy sebagai solusi permanen.
20. Jika integrasi tidak memungkinkan, laporkan keterbatasannya daripada membuat scraper yang tidak dapat diandalkan.
21. Buat test untuk setiap adapter dan collection pipeline.
22. Dokumentasikan setiap perubahan integrasi dan persyaratan platform.

---

## 21. Related Documentation

Gunakan dokumen ini bersama:

- `PRD.md`
- `TECH_STACK.md`
- `ARCHITECTURE.md`
- `DATA_MODEL.md`
- `MATCHING_RULES.md`
- `JOB_FINDER_APP_FLOW.md`

## 22. Final Notes

MVP harus memprioritaskan integrasi yang stabil dan dapat dipertanggungjawabkan.

Prioritas awal:

1. Remote OK
2. We Work Remotely
3. Manual discovery untuk LinkedIn
4. Manual discovery untuk Indeed
5. Manual discovery untuk Glints
6. Manual discovery untuk Wellfound

Jangan mengorbankan keamanan, stabilitas, dan kepatuhan platform hanya untuk membuat seluruh sumber terlihat otomatis.

Keberhasilan MVP diukur dari kemampuan mengumpulkan, menormalisasi, menyaring, dan menyimpan lowongan secara konsisten dari sumber yang benar-benar dapat diintegrasikan.
