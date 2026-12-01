# MATCHING_RULES.md

# Job Finder — Job Matching Engine Rules

## 1. Overview

Dokumen ini mendefinisikan aturan, algoritma, scoring system, filtering, dan mekanisme evaluasi kecocokan antara kandidat dan lowongan pekerjaan.

Matching Engine merupakan salah satu komponen inti Job Finder.

Tujuan utamanya adalah membantu pengguna menemukan lowongan yang paling relevan berdasarkan:

- Skills
- Work experience
- Location
- Employment type
- Salary expectations
- Job requirements
- Candidate preferences

Sistem harus mampu membedakan lowongan yang benar-benar cocok, lowongan yang berpotensi cocok, dan lowongan yang tidak memenuhi kebutuhan kandidat.

### 1.1 Matching Strategy

Job Finder menggunakan pendekatan Hybrid Matching:

| Component            | Responsibility                                               | Priority |
| -------------------- | ------------------------------------------------------------ | -------- |
| Rule-based matching  | Scoring dan filtering berdasarkan aturan terstruktur         | Primary  |
| Semantic matching    | Memahami kesamaan makna antara skill dan deskripsi pekerjaan | Optional |
| AI-assisted analysis | Memberikan insight dan penjelasan tambahan                   | Optional |

Rule-based matching harus dapat berjalan sepenuhnya secara lokal tanpa API eksternal.

AI tidak boleh menjadi dependency wajib.

### 1.2 Core Principles

1. Matching harus berdasarkan data kandidat dan lowongan yang tersedia.
2. Setiap skor harus dapat dijelaskan.
3. Informasi yang tidak diketahui tidak boleh dianggap cocok.
4. Missing information tidak otomatis berarti kandidat tidak memenuhi syarat.
5. Required qualifications harus dibedakan dari preferred qualifications.
6. User preferences harus memengaruhi hasil matching.
7. Pengguna harus tetap dapat melihat lowongan dengan skor rendah.
8. Matching harus konsisten dan dapat direproduksi.
9. AI tidak boleh mengarang pengalaman, skill, atau kualifikasi kandidat.
10. Matching score bukan jaminan diterima bekerja.

---

## 2. Matching Inputs

Matching Engine menggunakan empat input utama.

### 2.1 Candidate Profile

Data yang digunakan:

```ts
interface MatchingCandidateInput {
	skills: CandidateSkill[];

	yearsOfExperience?: number;

	workExperiences: WorkExperience[];

	location: {
		city?: string;
		country?: string;
	};

	targetRoles: string[];

	targetCountries: string[];

	preferredWorkModes: WorkMode[];

	preferredEmploymentTypes: EmploymentType[];

	salaryExpectation?: {
		min?: number;
		max?: number;
		currency?: string;
		period: SalaryPeriod;
	};
}
```

### 2.2 Job Data

Data lowongan yang digunakan:

```ts
interface MatchingJobInput {
	title: string;

	company: string;

	description: string;

	location: {
		city?: string;
		country?: string;
		isWorldwide?: boolean;
	};

	workMode: WorkMode;

	employmentType: EmploymentType;

	experienceLevel: ExperienceLevel;

	salary?: {
		min?: number;
		max?: number;
		currency?: string;
		period: SalaryPeriod;
	};

	requirements: {
		skills: string[];
		qualifications: string[];
		experience?: string;
		education?: string;
	};
}
```

### 2.3 Job Preferences

Digunakan untuk menentukan preferensi pencarian:

- Target roles
- Target countries
- Excluded countries
- Preferred work modes
- Preferred employment types
- Experience levels
- Required skills
- Preferred skills
- Excluded keywords
- Salary expectations
- Minimum match score

### 2.4 Matching Configuration

Bobot, threshold, dan aturan matching harus disimpan dalam konfigurasi terpusat.

Jangan menyebarkan angka scoring ke berbagai komponen UI.

---

## 3. Scoring System

Setiap job mendapatkan skor antara 0 sampai 100.

### 3.1 Initial Weight Distribution

Bobot awal MVP:

| Category        | Weight |
| --------------- | -----: |
| Skills          |    35% |
| Experience      |    20% |
| Location        |    20% |
| Employment Type |    15% |
| Salary          |    10% |
| Total           |   100% |

Bobot ini merupakan konfigurasi awal yang dapat dikembangkan kemudian.

### 3.2 Category Scores

Setiap kategori menghasilkan skor 0–100.

```ts
interface MatchCategoryScores {
	skills: number;
	experience: number;
	location: number;
	employmentType: number;
	salary: number;
}
```

### 3.3 Weighted Score Formula

Rumus dasar:

\[
Score = \frac{\sum (CategoryScore_i \times Weight_i)}
{\sum Weight_i}
\]

Contoh:

| Category        | Score |   Weight | Contribution |
| --------------- | ----: | -------: | -----------: |
| Skills          |    90 |      35% |         31.5 |
| Experience      |    80 |      20% |           16 |
| Location        |   100 |      20% |           20 |
| Employment Type |   100 |      15% |           15 |
| Salary          |    70 |      10% |            7 |
| **Total**       |       | **100%** |     **89.5** |

Final Match Score: **90/100** setelah pembulatan.

### 3.4 Unknown Data Handling

Informasi yang tidak tersedia harus ditangani secara khusus.

Contoh:

- Job tidak mencantumkan salary.
- Kandidat belum mengisi salary expectation.
- Job tidak menyebutkan experience level.
- Lokasi lowongan tidak diketahui.

Aturan:

1. Unknown tidak otomatis mendapatkan skor 100.
2. Unknown tidak otomatis mendapatkan skor 0.
3. Jika suatu kategori tidak dapat dievaluasi, keluarkan kategori tersebut dari perhitungan.
4. Normalisasi ulang bobot berdasarkan kategori yang tersedia.
5. Simpan indikator bahwa terdapat informasi yang tidak diketahui.
6. Jika terlalu banyak kategori tidak tersedia, tampilkan confidence yang lebih rendah.

Contoh:

Jika salary tidak diketahui, gunakan:

\[
Score = \frac{Skills + Experience + Location + EmploymentType}
{0.90}
\]

Dengan masing-masing kontribusi tetap menggunakan bobot aslinya.

Catatan: Formula ini hanya berlaku jika salary memang tidak dapat dievaluasi, bukan jika salary diketahui tetapi tidak sesuai.

---

## 4. Skills Matching

<text>Weight: 35%</text>

Skills matching mengevaluasi kesesuaian antara skill kandidat dan skill yang dibutuhkan lowongan.

### 4.1 Skill Categories

Pisahkan skill menjadi:

- Required Skills
- Preferred Skills

Required Skills merupakan kemampuan yang secara eksplisit diwajibkan.

Preferred Skills merupakan kemampuan tambahan yang diinginkan perusahaan.

Jangan memperlakukan keduanya sebagai persyaratan yang sama.

### 4.2 Skill Normalization

Sebelum melakukan matching, normalisasikan nama skill.

Contoh:

| Original    | Normalized   |
| ----------- | ------------ |
| JS          | JavaScript   |
| TS          | TypeScript   |
| React.js    | React        |
| NodeJS      | Node.js      |
| Golang      | Go           |
| Postgres    | PostgreSQL   |
| TailwindCSS | Tailwind CSS |

Gunakan dictionary terpusat untuk alias yang diketahui.

Jangan menganggap dua skill sama hanya karena namanya mirip.

Contoh:

- Java tidak sama dengan JavaScript.
- React tidak sama dengan React Native.
- HTML tidak sama dengan CSS.
- SQL tidak sama dengan PostgreSQL.

### 4.3 Skill Score Formula

Gunakan bobot terpisah untuk required dan preferred skills.

Default:

- Required Skills: 80%
- Preferred Skills: 20%

\[
RequiredScore =
\frac{MatchedRequiredSkills}{TotalRequiredSkills}
\times 100
\]

\[
PreferredScore =
\frac{MatchedPreferredSkills}{TotalPreferredSkills}
\times 100
\]

\[
SkillScore =
(RequiredScore \times 0.8) +
(PreferredScore \times 0.2)
\]

Jika tidak ada preferred skills, normalisasikan bobot sehingga required skills menjadi 100% dari kategori skills.

Jika tidak ada required skills tetapi terdapat preferred skills, gunakan preferred skills sebagai dasar scoring dan tandai bahwa required-skill coverage tidak dapat dievaluasi.

Jika tidak ada skill yang diketahui pada lowongan, kategori skills menjadi UNKNOWN.

### 4.4 Skill Example

Job requirements:

```text
Required:
- JavaScript
- React
- HTML
- CSS

Preferred:
- TypeScript
- Tailwind CSS
```

Candidate:

```text
- JavaScript
- React
- HTML
- TypeScript
```

Result:

- Required matched: 3/4 = 75
- Preferred matched: 1/2 = 50

\[
SkillScore = (75 \times 0.8) + (50 \times 0.2)
\]

Skill Score: **70/100**

### 4.5 Skill Matching Levels

Gunakan tiga level:

| Level          | Description                                                 |
| -------------- | ----------------------------------------------------------- |
| Exact Match    | Skill cocok setelah normalisasi                             |
| Alias Match    | Skill cocok melalui alias yang terverifikasi                |
| Semantic Match | Skill memiliki kesamaan makna berdasarkan analisis tambahan |

MVP hanya wajib mendukung Exact Match dan Alias Match.

Semantic Match merupakan enhancement.

Jangan menyamakan semantic similarity dengan bukti bahwa kandidat memiliki skill tertentu.

---

## 5. Experience Matching

<text>Weight: 20%</text>

Kategori ini mengevaluasi kesesuaian pengalaman kandidat dengan tingkat pengalaman yang dibutuhkan.

### 5.1 Experience Levels

Gunakan enum:

```ts
type ExperienceLevel =
	'ENTRY_LEVEL' | 'JUNIOR' | 'MID_LEVEL' | 'SENIOR' | 'LEAD' | 'EXECUTIVE' | 'UNKNOWN';
```

### 5.2 Experience Mapping

| Candidate Experience | Typical Level |
| -------------------- | ------------- |
| 0 years              | ENTRY_LEVEL   |
| 1–2 years            | JUNIOR        |
| 3–5 years            | MID_LEVEL     |
| 6–8 years            | SENIOR        |
| 9+ years             | LEAD / SENIOR |

Mapping ini hanya heuristic awal.

Tingkat pengalaman aktual juga harus mempertimbangkan tanggung jawab dan kompleksitas pekerjaan, bukan sekadar jumlah tahun.

### 5.3 Experience Score

| Condition                                 |   Score |
| ----------------------------------------- | ------: |
| Candidate meets required experience       |     100 |
| Candidate slightly below requirement      |      75 |
| Candidate significantly below requirement |      40 |
| Candidate exceeds requirement             |     100 |
| Experience requirement unknown            | UNKNOWN |

Aturan tambahan:

- Exceeding experience requirements tidak boleh mengurangi skor.
- Freelance dan personal projects dapat menjadi bukti pengalaman yang relevan.
- Jangan menyamakan personal projects dengan professional employment.
- Jangan mengabaikan pengalaman non-formal jika skill dan tanggung jawabnya relevan.
- Jika lowongan membutuhkan pengalaman kerja profesional secara eksplisit, tandai sebagai persyaratan khusus yang perlu ditinjau pengguna.

### 5.4 Experience Evidence

Sistem dapat menggunakan:

- Years of experience
- Previous job titles
- Work responsibilities
- Relevant projects
- Employment history

Namun, sistem tidak boleh menyimpulkan pengalaman profesional yang tidak pernah dinyatakan kandidat.

---

## 6. Location Matching

<text>Weight: 20%</text>

Kategori ini mengevaluasi apakah lokasi dan batasan geografis lowongan sesuai dengan kandidat.

### 6.1 Work Mode

| Work Mode | Description   |
| --------- | ------------- |
| REMOTE    | Fully remote  |
| HYBRID    | Hybrid        |
| ONSITE    | Office-based  |
| UNKNOWN   | Not specified |

### 6.2 Location Scoring

| Condition                                              |              Score |
| ------------------------------------------------------ | -----------------: |
| Remote and candidate is eligible for advertised region |                100 |
| Remote worldwide                                       |                100 |
| Remote but candidate eligibility is unclear            | UNKNOWN or partial |
| Same city                                              |                100 |
| Same country                                           |                 90 |
| Relocation required and candidate accepts relocation   |                 85 |
| Location not specified                                 |            UNKNOWN |
| Candidate cannot work in the advertised region         |                  0 |

Jangan menganggap semua lowongan remote menerima kandidat dari seluruh negara.

Remote worldwide harus dibedakan dari:

- Remote US only
- Remote EU only
- Remote UK only
- Remote Asia
- Remote within a specific country

### 6.3 International Job Eligibility

Untuk lowongan internasional, periksa informasi berikut jika tersedia:

- Country restrictions
- Work authorization
- Visa sponsorship
- Time zone requirements
- Language requirements
- Relocation requirements

Gunakan status eligibility:

```ts
type EligibilityStatus =
	'ELIGIBLE' | 'NOT_ELIGIBLE' | 'UNKNOWN' | 'REQUIRES_SPONSORSHIP' | 'REQUIRES_RELOCATION';
```

Eligibility harus disimpan sebagai informasi tersendiri dan tidak boleh disimpulkan hanya dari kata "remote".

Jika perusahaan secara eksplisit menyatakan bahwa kandidat dari Indonesia tidak dapat melamar, tandai `NOT_ELIGIBLE`.

Jika informasi tidak tersedia, gunakan `UNKNOWN`.

Jangan menampilkan `UNKNOWN` seolah-olah berarti kandidat eligible.

### 6.4 Location Hard Filter

Jika pengguna memilih negara tertentu sebagai batasan wajib dan lowongan secara eksplisit tidak menerima kandidat dari negara tersebut, lowongan dapat dikeluarkan dari Best Matches.

Namun, pengguna tetap dapat melihatnya melalui halaman Discover Jobs jika tidak menggunakan filter tersebut.

---

## 7. Employment Type Matching

<text>Weight: 15%</text>

Mengevaluasi kesesuaian jenis pekerjaan.

### 7.1 Employment Types

```ts
type EmploymentType =
	'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'FREELANCE' | 'INTERNSHIP' | 'TEMPORARY' | 'UNKNOWN';
```

### 7.2 Scoring

| Condition            |   Score |
| -------------------- | ------: |
| Exact preferred type |     100 |
| Compatible type      |      75 |
| Not preferred        |      30 |
| Unknown              | UNKNOWN |

Jika pengguna belum menentukan preferensi employment type, jangan memberikan penalti.

Kategori dapat dikeluarkan dari perhitungan jika tidak dapat dievaluasi.

---

## 8. Salary Matching

<text>Weight: 10%</text>

Salary matching mengevaluasi apakah kompensasi yang ditawarkan sesuai dengan ekspektasi kandidat.

### 8.1 Salary Normalization

Salary harus mempertimbangkan:

- Minimum salary
- Maximum salary
- Currency
- Payment period

Contoh:

```ts
{
  min: 1000,
  max: 2000,
  currency: 'USD',
  period: 'MONTH'
}
```

Jangan membandingkan angka salary jika currency atau period berbeda tanpa melakukan normalisasi yang valid.

### 8.2 Salary Scoring

| Condition                                |   Score |
| ---------------------------------------- | ------: |
| Salary range meets candidate expectation |     100 |
| Salary range partially overlaps          |      75 |
| Salary is below expectation              |      30 |
| Salary unknown                           | UNKNOWN |

Jika salary expectation kandidat belum diisi, keluarkan kategori salary dari perhitungan.

Jika salary lowongan tidak diketahui, jangan menganggapnya memenuhi ekspektasi.

### 8.3 Currency Conversion

Currency conversion merupakan fitur opsional.

Jika dikembangkan:

- Gunakan exchange rate yang memiliki timestamp.
- Jangan menggunakan nilai tukar statis tanpa keterangan.
- Tampilkan currency asli pada detail lowongan.
- Jangan mengubah nilai salary sumber secara permanen.
- Jika nilai tukar tidak tersedia, tandai kategori salary sebagai UNKNOWN.

---

## 9. Hard Filters

Hard filters digunakan untuk mengeluarkan lowongan yang secara jelas tidak memenuhi batasan wajib pengguna.

Hard filters berbeda dengan scoring.

### 9.1 Available Filters

- Excluded countries
- Excluded keywords
- Explicit country restrictions
- Explicit work authorization restrictions
- Incompatible employment type, jika pengguna menandainya sebagai wajib
- Minimum experience requirement, jika pengguna memilih strict filtering

### 9.2 Hard Filter Rules

| Condition                                     | Action                       |
| --------------------------------------------- | ---------------------------- |
| Job country is explicitly excluded            | Exclude                      |
| Job explicitly rejects candidate's country    | Exclude                      |
| Required work authorization cannot be met     | Exclude                      |
| Job contains excluded keyword                 | Exclude                      |
| Required experience exceeds strict user limit | Exclude                      |
| Eligibility is unknown                        | Do not automatically exclude |
| Salary is unknown                             | Do not automatically exclude |

### 9.3 Important Rules

1. Hard filters harus berasal dari preferensi eksplisit pengguna atau persyaratan lowongan yang eksplisit.
2. Jangan membuat hard filter berdasarkan asumsi.
3. Unknown information tidak boleh otomatis dianggap sebagai pelanggaran.
4. Pengguna harus dapat mengubah filter.
5. Lowongan yang dikeluarkan dari Best Matches sebaiknya tetap dapat ditemukan di Discover Jobs.

---

## 10. Final Match Classification

Setelah memperoleh final score, klasifikasikan hasil matching.

| Score  | Classification  | Description      |
| ------ | --------------- | ---------------- |
| 85–100 | EXCELLENT_MATCH | Sangat relevan   |
| 70–84  | GOOD_MATCH      | Cocok            |
| 50–69  | POTENTIAL_MATCH | Memiliki potensi |
| 0–49   | LOW_MATCH       | Kecocokan rendah |

Contoh:

```ts
function classifyMatch(score: number) {
	if (score >= 85) return 'EXCELLENT_MATCH';
	if (score >= 70) return 'GOOD_MATCH';
	if (score >= 50) return 'POTENTIAL_MATCH';

	return 'LOW_MATCH';
}
```

Classification tidak menggantikan hard filters.

Lowongan dengan skor tinggi tetap dapat memiliki eligibility warning.

---

## 11. Match Confidence

Match score dan match confidence merupakan dua hal yang berbeda.

- Match score menunjukkan tingkat kecocokan berdasarkan informasi yang tersedia.
- Match confidence menunjukkan seberapa lengkap dan dapat dipercaya informasi yang digunakan untuk menghasilkan skor.

Contoh:

```ts
interface MatchConfidence {
	score: number;

	dataCompleteness: number;

	evaluatedCategories: string[];

	unknownCategories: string[];

	warnings: string[];
}
```

### 11.1 Confidence Calculation

Hitung proporsi bobot kategori yang berhasil dievaluasi:

\[
Confidence = \frac{EvaluatedWeight}{TotalWeight} \times 100
\]

Contoh:

Jika skills, experience, dan location dapat dievaluasi:

\[
Confidence = 35 + 20 + 20 = 75
\]

Confidence: **75/100**

### 11.2 Confidence Classification

| Confidence | Classification |
| ---------- | -------------- |
| 85–100     | HIGH           |
| 60–84      | MEDIUM         |
| 0–59       | LOW            |

Jangan menyamakan confidence tinggi dengan jaminan bahwa lowongan tersebut benar-benar cocok.

---

## 12. Match Explanation

Setiap hasil matching harus menyertakan alasan yang dapat dipahami pengguna.

Contoh:

```ts
interface MatchExplanation {
	positiveReasons: string[];

	negativeReasons: string[];

	warnings: string[];

	matchedSkills: string[];

	missingSkills: string[];

	eligibilityStatus: EligibilityStatus;
}
```

### 12.1 Positive Reasons

Contoh:

- Matches 4 of 5 required skills.
- Job accepts remote candidates worldwide.
- Candidate meets the experience requirement.
- Employment type matches your preference.

### 12.2 Negative Reasons

Contoh:

- Missing TypeScript requirement.
- Experience requirement is higher than your current experience.
- Salary range is below your expectation.

### 12.3 Warnings

Contoh:

- Salary information is unavailable.
- Country eligibility is not specified.
- Job description does not specify required experience.
- Remote availability is limited to selected countries.

Jangan menampilkan alasan yang tidak didukung oleh data.

---

## 13. Matching Result Data Contract

Hasil akhir matching harus kompatibel dengan `MatchResult` di `DATA_MODEL.md`.

Tambahkan informasi confidence dan eligibility jika diperlukan.

Contoh kontrak hasil:

```ts
interface MatchingResult {
	jobId: string;
	profileId: string;

	score: number;

	categoryScores: {
		skills: number;
		experience: number;
		location: number;
		employmentType: number;
		salary: number;
	};

	confidence: {
		score: number;
		evaluatedCategories: string[];
		unknownCategories: string[];
	};

	recommendation: 'EXCELLENT_MATCH' | 'GOOD_MATCH' | 'POTENTIAL_MATCH' | 'LOW_MATCH';

	eligibilityStatus: EligibilityStatus;

	matchedSkills: string[];
	missingSkills: string[];

	positiveReasons: string[];
	negativeReasons: string[];
	warnings: string[];

	matchingVersion: string;

	calculatedAt: string;
}
```

Catatan:

- Jika kontrak ini diterapkan, perbarui `MatchResult` dan Zod schema di `DATA_MODEL.md`.
- Jangan membuat dua interface hasil matching yang berbeda untuk tujuan yang sama.

---

## 14. Matching Pipeline

Seluruh proses matching harus mengikuti urutan berikut:

```mermaid
flowchart TD
    A[Candidate Profile] --> C[Matching Engine]
    B[Normalized Job] --> C
    P[Job Preferences] --> C

    C --> D[Input Validation]
    D --> E[Hard Filter Evaluation]

    E -->|Excluded| F[Record Exclusion Reason]
    E -->|Passed| G[Skills Matching]

    G --> H[Experience Matching]
    H --> I[Location Matching]
    I --> J[Employment Matching]
    J --> K[Salary Matching]

    K --> L[Calculate Weighted Score]
    L --> M[Calculate Confidence]
    M --> N[Generate Explanation]
    N --> O[Classify Match]
    O --> Q[Persist Match Result]
```

### Pipeline Rules

1. Validasi seluruh input.
2. Evaluasi hard filters.
3. Jika lolos, hitung setiap kategori.
4. Identifikasi kategori unknown.
5. Hitung weighted score.
6. Hitung confidence.
7. Tentukan classification.
8. Buat explanation.
9. Simpan hasil ke IndexedDB.
10. Tampilkan hasil pada UI.

Jangan menghitung ulang hasil matching tanpa alasan yang jelas.

---

## 15. Recalculation Rules

Matching harus dihitung ulang ketika:

- Candidate Profile berubah.
- Skills kandidat berubah.
- Work Experience berubah.
- Job Preferences berubah.
- Job requirements berubah.
- Job location berubah.
- Matching weights berubah.
- Matching algorithm version berubah.

Gunakan `matchingVersion` untuk mengetahui versi algoritma yang menghasilkan skor.

Contoh:

```ts
export const MATCHING_VERSION = '1.0.0';
```

Jangan menggunakan hasil matching lama jika versi algoritma sudah berubah.

Untuk MVP, hasil matching dapat dihitung ulang secara bertahap atau berdasarkan kebutuhan ketika halaman Best Matches dibuka.

---

## 16. AI-Assisted Matching

AI merupakan fitur tambahan yang dapat meningkatkan pemahaman terhadap deskripsi pekerjaan.

AI tidak boleh menggantikan rule-based matching.

### 16.1 AI Responsibilities

AI dapat membantu:

- Extract skills dari job description.
- Identify implicit requirements.
- Understand equivalent skill terminology.
- Summarize job requirements.
- Explain why a job may be relevant.
- Identify potential gaps in candidate qualifications.

### 16.2 AI Restrictions

AI tidak boleh:

- Mengarang skill kandidat.
- Mengarang pengalaman kerja.
- Mengarang pendidikan atau sertifikasi.
- Menganggap unknown information sebagai fakta.
- Menentukan eligibility tanpa bukti.
- Mengubah data sumber tanpa validasi.
- Menghasilkan skor tanpa explanation.

### 16.3 AI Integration

AI harus diimplementasikan sebagai adapter terpisah.

Contoh:

```text
matching/
├── model/
│   ├── types.ts
│   ├── rules.ts
│   └── scoring.ts
│
├── lib/
│   ├── rule-based-matcher.ts
│   ├── semantic-matcher.ts
│   └── ai-matcher.ts
│
└── index.ts
```

Jika AI provider tidak tersedia:

- Rule-based matching tetap berjalan.
- UI tidak boleh mengalami error.
- AI status dapat ditampilkan sebagai unavailable.
- Tidak boleh ada ketergantungan wajib pada API key eksternal.

Jangan menaruh private API keys di browser-side code.

---

## 17. UI Requirements

Hasil matching harus ditampilkan secara informatif.

### 17.1 Job Card

Setiap job card dapat menampilkan:

- Match score
- Match classification
- Job title
- Company
- Location
- Work mode
- Employment type
- Posted date
- Eligibility indicator jika diketahui

### 17.2 Job Detail

Job detail harus menampilkan:

- Overall match score
- Match confidence
- Category scores
- Matched skills
- Missing skills
- Positive reasons
- Negative reasons
- Eligibility warnings
- Salary compatibility

### 17.3 Example UI Data

```json
{
	"score": 89,
	"confidence": 75,
	"recommendation": "EXCELLENT_MATCH",
	"eligibilityStatus": "UNKNOWN",
	"matchedSkills": ["JavaScript", "React", "HTML"],
	"missingSkills": ["TypeScript"],
	"warnings": ["Country eligibility is not specified."]
}
```

Skor tinggi tidak boleh menyembunyikan peringatan eligibility.

### 17.4 User Control

Pengguna harus dapat:

- Mengubah preferensi matching.
- Mengubah minimum match score.
- Mengaktifkan atau menonaktifkan filter tertentu.
- Melihat lowongan dengan skor rendah.
- Membuka detail alasan matching.
- Memicu recalculation jika profil berubah.

---

## 18. Testing Requirements

Matching Engine harus memiliki unit test yang mencakup:

### Skills

- Exact skill match.
- Alias skill match.
- Required skill matching.
- Preferred skill matching.
- No skill information.
- Duplicate skills.
- Similar but different skill names.

### Experience

- Exact experience match.
- Candidate exceeds requirements.
- Candidate slightly below requirements.
- Candidate significantly below requirements.
- Unknown experience.

### Location

- Worldwide remote.
- Country-restricted remote.
- Same country.
- Different country.
- Relocation required.
- Unknown eligibility.
- Explicitly ineligible candidate.

### Employment Type

- Exact match.
- Compatible type.
- Incompatible type.
- Unknown preference.

### Salary

- Exact salary range.
- Salary overlap.
- Below expectation.
- Unknown salary.
- Currency mismatch.
- Different payment periods.

### Scoring

- Correct weighted score.
- Unknown category normalization.
- Zero evaluable categories.
- Score boundaries.
- Correct classification.
- Confidence calculation.

### Hard Filters

- Excluded country.
- Excluded keyword.
- Work authorization restriction.
- Unknown eligibility.
- Strict experience filter.

### Regression Tests

Setiap perubahan algoritma harus memastikan bahwa:

- Hasil sebelumnya tidak berubah tanpa alasan.
- Unknown data tidak menghasilkan skor palsu.
- Eligibility warnings tetap ditampilkan.
- Tidak ada pembagian dengan nol.
- Skor selalu berada dalam rentang 0–100.

---

## 19. MVP Implementation Priority

Implementasikan matching secara bertahap.

### Phase 1 — Core Rule-Based Matching

- Input validation.
- Skill normalization.
- Required and preferred skill scoring.
- Experience scoring.
- Location scoring.
- Employment type scoring.
- Salary scoring.
- Weighted score.
- Match classification.
- Basic explanations.
- Confidence calculation.

### Phase 2 — Filtering & Eligibility

- Hard filters.
- Country restrictions.
- Work authorization.
- Remote eligibility.
- Excluded keywords.
- Strict user preferences.

### Phase 3 — Improved Matching

- Skill alias dictionary expansion.
- More accurate experience evaluation.
- Better location normalization.
- Salary currency normalization.
- Incremental recalculation.

### Phase 4 — AI Enhancement

- Semantic skill matching.
- AI-assisted job analysis.
- AI-generated match explanation.
- Optional external AI provider.

Jangan mengimplementasikan Phase 4 sebelum Phase 1 dan Phase 2 stabil.

---

## 20. Implementation Rules for Claude Code

Claude Code wajib mematuhi aturan berikut:

1. Gunakan rule-based matching sebagai default.
2. Jangan membuat AI sebagai dependency wajib.
3. Gunakan konfigurasi bobot terpusat.
4. Pastikan seluruh kategori menghasilkan skor 0–100 atau UNKNOWN.
5. Terapkan bobot ulang jika kategori tidak dapat dievaluasi.
6. Pisahkan match score dan match confidence.
7. Pisahkan hard filters dan soft scoring.
8. Jangan menyimpulkan eligibility dari label remote saja.
9. Jangan menganggap missing information sebagai positive match.
10. Jangan mengarang data kandidat.
11. Jangan mengarang persyaratan lowongan.
12. Buat explanation untuk setiap hasil matching.
13. Gunakan `matchingVersion`.
14. Simpan hasil matching melalui Dexie.
15. Buat unit test untuk setiap kategori.
16. Ikuti kontrak data pada `DATA_MODEL.md`.
17. Jika mengubah kontrak MatchResult, perbarui `DATA_MODEL.md` dan migration yang relevan.
18. Jangan menambahkan scoring logic di komponen UI.

---

## 20.1 Implementation Notes (M8, version 1.0.0)

Code: `src/lib/features/calculate-job-match/` (configuration in `model/matching-config.ts`, rules in `model/rules.ts`, scoring in `model/calculate-match.ts`, persistence in `lib/recalculate-matches.ts`).

- **Required vs preferred skills:** collected listings only name the skills they mention, so all of them are treated as required. The engine already supports preferred skills (§4.3) once job data separates them.
- **Candidate skills** include skills listed on personal projects.
- **Experience:** an explicit "N+ years of experience" in the description wins, then the title's seniority (§5.2 mapping read in reverse). Candidate years come from the stated `yearsOfExperience`, otherwise from dated employment and freelance periods (overlaps counted once). Personal projects never add years. When the gap is large, relevant projects raise the score one step (40 → 75), and never to "meets". A job that asks for _professional_ experience gets a review warning.
- **Slightly below** means a gap of at most 1 year or 25% of the requirement.
- **Location:** worldwide → eligible. A country restriction ("US Only") against another candidate country → `NOT_ELIGIBLE`, score 0. A region without a country, or an unknown candidate country → `UNKNOWN`, left out of the score. On-site or hybrid abroad needs relocation: 85 if the country is a target country, otherwise 0. Explicit "must be authorized to work in X" plus "no visa sponsorship" → `NOT_ELIGIBLE`; "visa sponsorship available" → `REQUIRES_SPONSORSHIP`. A mismatched preferred work mode adds a negative reason but does not change the score.
- **Employment:** preferred types come from the profile plus job preferences. CONTRACT, FREELANCE and TEMPORARY count as compatible.
- **Salary:** the expectation comes from the profile, otherwise from job preferences. Only MONTH ↔ YEAR are converted; hour and day rates depend on workload and are not compared. Different currencies are not compared (no exchange-rate source).
- **Hard filters:** excluded countries, excluded keywords, explicit `NOT_ELIGIBLE` and, since 1.1.0, a title that matches none of the target roles (§20.2). Strict experience and employment-type filters need preference fields that do not exist yet.
- **Recommendations (best matches):** a result is recommended when its score is at or above `minimumMatchScore` (70 when the user has no preferences), at least one of the candidate's skills other than a soft skill appears in the listing (otherwise a remote job with no recognised skills can score 100 on location alone; §20.2), it has no exclusion reasons, it is not `NOT_ELIGIBLE`, the job is not Not interested or Rejected, and the job has not passed its expiry date (`expiresAt`). With `includeUnknownInformation` off, `UNKNOWN` eligibility and LOW confidence are left out too. Preferred experience levels are stored but not scored yet.
- **Recalculation:** at app start, after every collection run, and after the profile or preferences are saved. Results whose `inputHash` is unchanged are skipped, and a version bump invalidates every hash.

## 20.2 Target Roles and Soft Skills (TASKS.md M18, versions 1.1.0–1.2.0)

Before 1.1.0 the job title was never compared, and soft skills counted as shared skills, so an "Account Executive" listing that mentions communication fully matched a developer whose CV lists Communication. On 2026-12-01, 153 of 194 non-engineering listings from two company boards had at least one recognised skill.

- **Target roles** come from Job Preferences ("Target job titles and roles"); when that list is empty, the parts of the CV headline split at `| , / ; ( ) · • – —` and " - " are used (1.2.0): "Software Developer (Frontend, Backend)" → Software Developer, Frontend, Backend. The candidate profile's `targetRoles` field has no editor yet and is not used.
- **Title match** (`findMatchingRole` in `src/lib/entities/job/model/role-match.ts`): every word of a target role must appear in the title, in any order. Before comparing, "front end"/"front-end" → frontend, "back end" → backend, "full stack" → fullstack; developer, engineer, programmer, dev and SWE are one word; seniority and filler words (senior, junior, lead, staff, principal, I–IV, and, of, …) are ignored. "Backend Developer" matches "Senior Software Engineer, Back-End"; "Software Developer" does not match "Software Engineering Manager" or "Data Engineer".
- **Skill in the title** (1.2.0): a developer or engineer title that names one of the candidate's technical skills also fits ("Senior Svelte Developer" for a candidate with Svelte), so stack-named titles are not lost. Soft skills never count.
- **Effect:** when the user has target roles and the title fits neither a role nor a skill, the result gets the exclusion reason "The job title matches none of your target roles (…)" and is not recommended. The score itself is unchanged. A match adds the positive reason "The job title matches your target role …". Without target roles nothing changes.
- **Soft skills** (Communication, Leadership, Teamwork, Problem Solving; `soft: true` in the skill vocabulary) still count in the skills score but do not satisfy the "at least one shared skill" rule for recommendations.
- **Discover** shows by default only jobs that fit (1.2.0, D36): the title fits as above and the stored match result has no exclusion reason (excluded country or keyword, not eligible). Jobs the user acted on (saved, applied, …) always show. "Only jobs that fit my target roles and preferences" can be turned off (`?roles=0`) to see every job. Saved jobs are never filtered.
- **Recommendations default to a minimum score of 85** (Excellent match, D35) for users without saved preferences and as the form default; a saved preference keeps its own value.
- **Limits:** a title containing all the words of a role in another sense still fits ("VP, Software Engineering, Quality and Developer Experience" fits "Software Developer"); titles in other languages (e.g. "Pengembang Perangkat Lunak") and role names not written as words of the title (a target "Web Developer" against "Svelte Engineer") do not match; add such titles as extra target roles.

## 21. Related Documentation

Gunakan dokumen ini bersama:

- `PRD.md`
- `TECH_STACK.md`
- `ARCHITECTURE.md`
- `DATA_MODEL.md`
- `JOB_FINDER_APP_FLOW.md`
- `COLLECTION_STRATEGY.md`

## 22. Final Notes

Matching Engine harus membantu pengguna membuat keputusan, bukan membuat keputusan otomatis atas nama pengguna.

Prioritas utama adalah:

- Accurate matching
- Explainable scoring
- Reliable eligibility handling
- Consistent results
- Transparent unknown information
- User-controlled preferences

Aplikasi tidak boleh menyatakan bahwa pengguna eligible atau memenuhi seluruh persyaratan jika informasi yang tersedia belum cukup untuk membuktikannya.

Matching score merupakan indikator relevansi, bukan probabilitas diterima bekerja.
