# DATA_MODEL.md

# Job Finder — Data Model & Database Schema

## 1. Overview

Dokumen ini mendefinisikan struktur data dan skema penyimpanan untuk aplikasi Job Finder.

Tujuannya adalah memastikan seluruh fitur menggunakan struktur data yang konsisten, mudah dikembangkan, dan dapat dipelihara.

Job Finder menggunakan pendekatan **local-first**, sehingga data pengguna disimpan secara lokal di browser tanpa membutuhkan backend khusus untuk MVP.

### 1.1 Storage Technology

| Storage             | Technology   | Purpose                                       |
| ------------------- | ------------ | --------------------------------------------- |
| Primary database    | IndexedDB    | Menyimpan data utama aplikasi                 |
| Database wrapper    | Dexie.js     | Mengelola IndexedDB                           |
| Lightweight storage | localStorage | Menyimpan pengaturan UI dan preferensi ringan |
| Validation          | Zod          | Memvalidasi data masuk dan keluar             |

### 1.2 Storage Responsibilities

**IndexedDB melalui Dexie.js:**

- Jobs
- Candidate Profile
- Resumes / CV files
- Skills
- Job Sources
- Job Preferences
- Match Results
- Applications
- Collection Runs
- Collection Errors

**localStorage:**

- Theme preference
- Sidebar state
- UI preferences
- Default view settings
- Non-sensitive application preferences

Jangan menyimpan data utama seperti CV, job listings, atau application records di localStorage.

IndexedDB menjadi single source of truth untuk seluruh data domain aplikasi.

---

## 2. Entity Relationship Overview

Relasi utama antarentitas:

```mermaid
erDiagram
    CANDIDATE_PROFILE ||--o{ RESUME : owns
    CANDIDATE_PROFILE ||--o{ SKILL : has
    CANDIDATE_PROFILE ||--o{ MATCH_RESULT : receives
    CANDIDATE_PROFILE ||--o{ JOB_PREFERENCE : configures

    JOB ||--o{ MATCH_RESULT : evaluated_in
    JOB ||--o{ APPLICATION : tracks
    JOB ||--o{ JOB_SOURCE_RECORD : collected_from

    JOB_SOURCE ||--o{ JOB_SOURCE_RECORD : provides
    JOB_SOURCE ||--o{ COLLECTION_RUN : executes

    COLLECTION_RUN ||--o{ COLLECTION_ERROR : contains
```

Catatan:

- Satu job dapat berasal dari beberapa sumber.
- Satu job dapat memiliki satu atau beberapa hasil matching dari waktu yang berbeda.
- Satu job hanya memiliki satu application record aktif dalam MVP.
- Candidate Profile dapat memiliki beberapa versi CV.
- Collection Run mencatat setiap proses pengumpulan lowongan.

---

## 3. Shared Types

### 3.1 Base Entity

Seluruh entitas yang disimpan di IndexedDB harus menggunakan identifier dan timestamp yang konsisten.

```ts
export interface BaseEntity {
	id: string;
	createdAt: string;
	updatedAt: string;
}
```

Ketentuan:

- `id` menggunakan UUID.
- Timestamp menggunakan ISO 8601 UTC.
- Jangan menggunakan array index sebagai identifier.
- `createdAt` tidak berubah setelah data dibuat.
- `updatedAt` diperbarui ketika data berubah.

Utility yang disarankan:

```ts
export function createId(): string {
	return crypto.randomUUID();
}

export function getCurrentTimestamp(): string {
	return new Date().toISOString();
}
```

### 3.2 Common Enums

```ts
export type JobStatus =
	'NEW' | 'SAVED' | 'INTERESTED' | 'APPLIED' | 'INTERVIEW' | 'REJECTED' | 'NOT_INTERESTED';

export type EmploymentType =
	'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'FREELANCE' | 'INTERNSHIP' | 'TEMPORARY' | 'UNKNOWN';

export type WorkMode = 'REMOTE' | 'HYBRID' | 'ONSITE' | 'UNKNOWN';

export type ExperienceLevel =
	'ENTRY_LEVEL' | 'JUNIOR' | 'MID_LEVEL' | 'SENIOR' | 'LEAD' | 'EXECUTIVE' | 'UNKNOWN';

export type SalaryPeriod = 'HOUR' | 'DAY' | 'MONTH' | 'YEAR' | 'UNKNOWN';

export type SourceStatus = 'ACTIVE' | 'PAUSED' | 'UNAVAILABLE' | 'ERROR';

export type CollectionStatus = 'RUNNING' | 'COMPLETED' | 'PARTIAL' | 'FAILED' | 'CANCELLED';

export type ApplicationStatus = 'APPLIED' | 'INTERVIEW' | 'REJECTED' | 'OFFER' | 'WITHDRAWN';
```

Gunakan `UNKNOWN` ketika informasi memang tidak tersedia. Jangan mengarang atau menebak informasi lowongan.

---

## 4. Domain Entities

## 4.1 Job

Job merupakan entitas utama aplikasi yang menyimpan lowongan pekerjaan setelah proses normalisasi.

```ts
export interface Job extends BaseEntity {
	title: string;
	company: string;

	description: string;
	descriptionText?: string;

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
		experience?: string;
		education?: string;
	};

	benefits?: string[];

	applicationUrl: string;
	canonicalUrl?: string;
	postedAt?: string;
	expiresAt?: string;

	status: JobStatus;

	isActive: boolean;

	firstCollectedAt: string;
	lastCollectedAt: string;

	sourceIds: string[];
	sourceRecordIds: string[];

	deduplicationKey: string;
}
```

Ketentuan:

- `title`, `company`, dan `applicationUrl` wajib tersedia.
- `description` boleh kosong jika sumber tidak menyediakan deskripsi.
- `salary` bersifat opsional.
- `postedAt` boleh kosong jika tanggal publikasi tidak tersedia.
- `status` merupakan status pengguna terhadap lowongan.
- `isActive` menunjukkan apakah lowongan masih dianggap aktif oleh sumber.
- `sourceIds` berisi ID sumber yang menyediakan lowongan.
- `sourceRecordIds` berisi ID seluruh rekaman sumber yang terhubung ke job tersebut.
- `canonicalUrl` adalah `applicationUrl` yang dinormalisasi, kunci deduplikasi kedua (§8.1); diindeks di Dexie.

Jangan menghapus job hanya karena sumber tidak lagi menampilkannya. Perbarui `isActive` berdasarkan informasi yang tersedia.

## 4.2 Job Source Record

Entitas ini menyimpan informasi asli lowongan dari setiap platform sebelum atau setelah normalisasi.

Tujuannya adalah menjaga provenance dan mendukung deduplikasi lintas platform.

```ts
export interface JobSourceRecord extends BaseEntity {
	jobId: string;
	sourceId: string;

	externalId?: string;
	originalUrl: string;

	rawData: Record<string, unknown>;

	collectedAt: string;
	lastSeenAt: string;

	contentHash: string;
}
```

Ketentuan:

- `jobId` menghubungkan rekaman dengan Job yang sudah dinormalisasi.
- `sourceId` menunjukkan platform asal.
- `externalId` digunakan jika platform menyediakan ID lowongan.
- `rawData` menyimpan data asli yang relevan dari sumber.
- `contentHash` membantu mendeteksi perubahan konten.
- Jangan menyimpan credential atau informasi autentikasi di `rawData`.

## 4.3 Candidate Profile

Menyimpan profil kandidat yang digunakan untuk proses matching.

```ts
export interface CandidateProfile extends BaseEntity {
	fullName: string;

	email?: string;
	phone?: string;

	headline?: string;
	summary?: string;

	location: {
		city?: string;
		region?: string;
		country?: string;
	};

	yearsOfExperience?: number;

	education: Education[];

	skills: CandidateSkill[];

	languages: CandidateLanguage[];

	workExperiences: WorkExperience[];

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

	activeResumeId?: string;

	links?: string[];
	certifications?: string[];
	projects?: Project[];
}
```

Supporting types:

```ts
export interface Education {
	id: string;
	institution: string;
	degree?: string;
	fieldOfStudy?: string;
	startDate?: string;
	endDate?: string;
	isCurrent: boolean;
}

export interface CandidateSkill {
	name: string;
	normalizedName: string;
	proficiency?: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT';
	yearsOfExperience?: number;
}

export interface CandidateLanguage {
	name: string;
	proficiency?: 'BASIC' | 'INTERMEDIATE' | 'ADVANCED' | 'FLUENT' | 'NATIVE';
}

export interface Project {
	id: string;
	name: string;
	description?: string;
	url?: string;
	skills: string[];
}

export interface WorkExperience {
	id: string;
	company: string;
	position: string;
	description?: string;
	employmentType?: EmploymentType;
	startDate?: string;
	endDate?: string;
	isCurrent: boolean;
}
```

Ketentuan:

- MVP hanya menggunakan satu Candidate Profile aktif.
- Profil dapat diperbarui melalui form maupun hasil analisis CV.
- Informasi yang tidak dapat ditemukan harus dibiarkan kosong.
- Data hasil ekstraksi CV harus dapat ditinjau dan diedit pengguna sebelum disimpan.
- `projects` menyimpan proyek pribadi/freelance sebagai bukti pengalaman, terpisah dari `workExperiences`; jangan disamakan dengan pekerjaan formal. `links`, `certifications`, dan `projects` opsional (Decision Log D14).

## 4.4 Resume

Menyimpan informasi dan file CV pengguna.

```ts
export interface Resume extends BaseEntity {
	name: string;

	fileName: string;
	fileType: 'PDF' | 'DOCX';
	fileSize: number;

	fileBlob: Blob;

	extractedText?: string;

	analysisStatus: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';

	analysisError?: string;

	profileSnapshot?: {
		fullName?: string;
		headline?: string;
		skills: string[];
		experienceSummary?: string;
	};

	version: number;

	isActive: boolean;
}
```

Ketentuan:

- File asli disimpan sebagai `Blob` di IndexedDB.
- Jangan menyimpan file CV dalam bentuk Base64 di localStorage.
- Setiap CV baru atau revisi yang disimpan menjadi versi baru.
- `profileSnapshot` menyimpan ringkasan hasil analisis pada saat CV diproses.
- Pengguna tetap dapat mengedit profil secara manual.

## 4.5 Job Preference

Menyimpan preferensi pencarian dan matching kandidat.

```ts
export interface JobPreference extends BaseEntity {
	targetRoles: string[];

	targetCountries: string[];

	/** Cities or regions; optional, added in M11 without a migration. */
	preferredLocations?: string[];

	excludedCountries: string[];

	workModes: WorkMode[];

	employmentTypes: EmploymentType[];

	experienceLevels: ExperienceLevel[];

	requiredSkills: string[];

	preferredSkills: string[];

	excludedKeywords: string[];

	salary?: {
		min?: number;
		max?: number;
		currency?: string;
		period: SalaryPeriod;
	};

	minimumMatchScore: number;

	includeUnknownInformation: boolean;
}
```

Ketentuan:

- MVP hanya menggunakan satu konfigurasi preferensi aktif.
- `minimumMatchScore` berada pada rentang 0–100.
- `requiredSkills` dan `preferredSkills` harus dibedakan.
- `includeUnknownInformation` mengontrol apakah lowongan dengan informasi yang belum diketahui tetap dapat ditampilkan.
- Preferensi pencarian dapat diperbarui tanpa mengubah data job yang sudah dikumpulkan.

## 4.6 Job Source

Menyimpan konfigurasi setiap platform sumber lowongan.

```ts
export interface JobSource extends BaseEntity {
	name: string;

	slug:
		| 'linkedin'
		| 'glints'
		| 'indeed'
		| 'remoteok'
		| 'weworkremotely'
		| 'wellfound'
		| 'jobicy'
		| 'arbeitnow'
		| 'remotive'
		| 'himalayas'
		| 'greenhouse'
		| 'lever'
		| 'ashby';

	status: SourceStatus;

	isEnabled: boolean;

	lastCollectedAt?: string;
	nextCollectionAt?: string;

	lastError?: string;

	configuration: {
		searchKeywords: string[];
		locations: string[];
		maxResults?: number;
		// Greenhouse, Lever, Ashby only (M17, D27): max 25, token is the board name in the URL.
		companies?: { token: string; name: string }[];
	};
}
```

Ketentuan:

- Setiap sumber memiliki adapter tersendiri.
- Kegagalan satu sumber tidak boleh menghentikan sumber lainnya.
- `isEnabled` mengontrol apakah sumber ikut dalam proses collection.
- Status `UNAVAILABLE` digunakan ketika integrasi tidak dapat dijalankan melalui metode yang layak dan diizinkan.
- Jangan menyimpan API keys, session cookies, password, atau credentials di konfigurasi ini.

## 4.7 Match Result

Menyimpan hasil evaluasi kecocokan antara kandidat dan lowongan. Kontrak ini mengikuti `MATCHING_RULES.md` §13 (diterapkan di M8, database version 2).

```ts
export type MatchCategory = 'skills' | 'experience' | 'location' | 'employmentType' | 'salary';

export interface MatchResult extends BaseEntity {
	jobId: string;
	profileId: string;

	/** `null` when no category could be evaluated: no score is invented. */
	score: number | null;

	/** `null` = UNKNOWN: the category was left out and the weights renormalized. */
	categoryScores: Record<MatchCategory, number | null>;

	confidence: {
		score: number; // share of the total weight that was evaluated, 0–100
		level: 'HIGH' | 'MEDIUM' | 'LOW';
		evaluatedCategories: MatchCategory[];
		unknownCategories: MatchCategory[];
	};

	recommendation: 'EXCELLENT_MATCH' | 'GOOD_MATCH' | 'POTENTIAL_MATCH' | 'LOW_MATCH' | null;

	eligibilityStatus:
		'ELIGIBLE' | 'NOT_ELIGIBLE' | 'UNKNOWN' | 'REQUIRES_SPONSORSHIP' | 'REQUIRES_RELOCATION';

	/** Hard-filter violations; a non-empty list keeps the job out of best matches. */
	exclusionReasons: string[];

	matchedSkills: string[];
	missingSkills: string[];

	positiveReasons: string[];
	negativeReasons: string[];
	warnings: string[];

	matchingVersion: string;
	/** Fingerprint of job content, profile, preferences and version; unchanged = no recalculation. */
	inputHash: string;

	profileUpdatedAt: string;
	calculatedAt: string;
}
```

Ketentuan:

- `score` dan setiap `categoryScores` menggunakan rentang 0–100, atau `null` jika tidak dapat dievaluasi.
- Hasil matching harus dapat dijelaskan melalui `positiveReasons`, `negativeReasons` dan `warnings`.
- `missingSkills` berarti "tidak ditemukan di CV", tidak otomatis berarti kandidat tidak memenuhi syarat.
- Jangan menganggap informasi yang tidak diketahui sebagai informasi yang cocok; `UNKNOWN` eligibility tidak sama dengan eligible.
- Hasil matching dihitung ulang ketika `inputHash` berubah (profil, preferensi, konten job, atau versi aturan).
- `matchingVersion` mengidentifikasi versi algoritma yang digunakan.
- Match results adalah data turunan: migration version 2 mengosongkan tabel ini karena bentuk lamanya tidak kompatibel. Data pengguna lain tidak disentuh.

## 4.8 Application

Menyimpan riwayat proses lamaran pengguna.

```ts
export interface Application extends BaseEntity {
	jobId: string;

	status: ApplicationStatus;

	appliedAt?: string;

	resumeId?: string;

	notes?: string;

	contacts?: {
		name?: string;
		email?: string;
		role?: string;
	}[];

	events: ApplicationEvent[];
}
```

Supporting type:

```ts
export interface ApplicationEvent {
	id: string;

	type: 'APPLIED' | 'INTERVIEW' | 'OFFER' | 'REJECTED' | 'WITHDRAWN' | 'NOTE';

	date: string;

	description?: string;
}
```

Ketentuan:

- Satu job hanya memiliki satu application record aktif.
- `jobId` harus mengarah ke job yang valid.
- `resumeId` opsional dan menunjukkan CV yang digunakan saat melamar.
- Setiap perubahan status penting dicatat dalam `events`.
- Application status dan Job status harus tetap sinkron.

Mapping status:

| Application Status | Job Status |
| ------------------ | ---------- |
| APPLIED            | APPLIED    |
| INTERVIEW          | INTERVIEW  |
| REJECTED           | REJECTED   |
| OFFER              | APPLIED    |
| WITHDRAWN          | SAVED      |

Status `OFFER` tetap disimpan di Application, meskipun Job menggunakan status `APPLIED`.

## 4.9 Collection Run

Mencatat setiap proses pengumpulan lowongan.

```ts
export interface CollectionRun extends BaseEntity {
	status: CollectionStatus;

	startedAt: string;
	completedAt?: string;

	sourceIds: string[];

	statistics: {
		totalSources: number;
		successfulSources: number;
		failedSources: number;

		jobsFound: number;
		jobsCreated: number;
		jobsUpdated: number;
		duplicatesSkipped: number;
	};

	errors: string[];
}
```

Ketentuan:

- Setiap proses collection menghasilkan satu Collection Run.
- Simpan statistik setiap proses.
- Collection Run harus tetap disimpan meskipun sebagian sumber gagal.
- Jangan menganggap collection berhasil sepenuhnya jika ada sumber yang gagal.

## 4.10 Collection Error

Menyimpan detail error per sumber.

```ts
export interface CollectionError extends BaseEntity {
	collectionRunId: string;
	sourceId: string;

	errorCode?: string;
	message: string;

	occurredAt: string;

	recoverable: boolean;
}
```

Gunakan entitas ini untuk membantu pengguna memahami mengapa suatu sumber tidak dapat mengumpulkan lowongan.

---

## 5. Dexie Database Schema

### 5.1 Database Definition

Nama database:

`JobFinderDB`

Buat database melalui Dexie.

```ts
import Dexie, { type Table } from 'dexie';

export class JobFinderDatabase extends Dexie {
	jobs!: Table<Job>;
	jobSourceRecords!: Table<JobSourceRecord>;

	candidateProfiles!: Table<CandidateProfile>;
	resumes!: Table<Resume>;
	jobPreferences!: Table<JobPreference>;

	jobSources!: Table<JobSource>;
	matchResults!: Table<MatchResult>;

	applications!: Table<Application>;

	collectionRuns!: Table<CollectionRun>;
	collectionErrors!: Table<CollectionError>;

	constructor() {
		super('JobFinderDB');

		this.version(1).stores({
			jobs: [
				'id',
				'status',
				'title',
				'company',
				'location.country',
				'workMode',
				'employmentType',
				'experienceLevel',
				'isActive',
				'postedAt',
				'firstCollectedAt',
				'deduplicationKey',
				'*sourceIds'
			].join(','),

			jobSourceRecords: [
				'id',
				'jobId',
				'sourceId',
				'externalId',
				'originalUrl',
				'contentHash',
				'lastSeenAt',
				'[sourceId+externalId]'
			].join(','),

			candidateProfiles: 'id, updatedAt',

			resumes: 'id, version, isActive, createdAt',

			jobPreferences: 'id, updatedAt',

			jobSources: 'id, slug, status, isEnabled',

			matchResults: [
				'id',
				'jobId',
				'profileId',
				'score',
				'recommendation',
				'calculatedAt',
				'[jobId+profileId]'
			].join(','),

			applications: ['id', 'jobId', 'status', 'appliedAt', 'updatedAt', '++createdOrder']
				.filter(Boolean)
				.join(','),

			collectionRuns: 'id, status, startedAt, completedAt',

			collectionErrors: 'id, collectionRunId, sourceId, occurredAt'
		});
	}
}

export const db = new JobFinderDatabase();
```

Implementation notes:

- TypeScript interface dan Dexie schema harus disimpan dalam modul terpisah.
- Jangan menggunakan `++createdOrder` sebagai field jika tidak didefinisikan di interface. Jika tidak diperlukan, gunakan schema `id, jobId, status, appliedAt, updatedAt`.
- Schema di atas adalah baseline awal, bukan alasan untuk mengabaikan validasi dan migration.
- Jangan menggunakan index pada field yang tidak benar-benar diperlukan.
- Dexie compound indexes menggunakan format `[fieldA+fieldB]`.
- Multi-entry indexes menggunakan prefix `*`.

### 5.2 Recommended Folder Structure

```text
src/
├── entities/
│   ├── job/
│   │   ├── model/
│   │   │   ├── types.ts
│   │   │   ├── schema.ts
│   │   │   └── constants.ts
│   │   └── index.ts
│   │
│   ├── candidate-profile/
│   ├── resume/
│   ├── job-source/
│   ├── job-preference/
│   ├── match-result/
│   └── application/
│
├── shared/
│   └── lib/
│       └── database/
│           ├── database.ts
│           ├── schema.ts
│           ├── migrations.ts
│           └── index.ts
```

Sesuaikan struktur ini dengan aturan Feature-Sliced Design pada `ARCHITECTURE.md`.

Implementasi aktual: setiap slice berada di `src/lib/entities/<slice>/` dengan `model/<slice>.schema.ts` (schema Zod; tipe TypeScript diturunkan dengan `z.infer`) dan `api/<slice>.repository.ts`. `JobSourceRecord` berada di slice `job`, dan `CollectionError` di slice `collection-run`.

---

## 6. Data Relationships & Constraints

### 6.1 Job and Source Relationship

Satu job dapat dikumpulkan dari beberapa sumber.

Contoh:

```text
Job: Frontend Developer

├── LinkedIn Record
├── Indeed Record
└── Glints Record
```

Semua record tersebut terhubung dengan satu `jobId`.

Jangan membuat tiga Job terpisah jika ketiganya merupakan lowongan yang sama.

### 6.2 Candidate Profile

MVP hanya mendukung satu Candidate Profile aktif.

Gunakan satu record utama di `candidateProfiles`.

### 6.3 Job Preference

MVP hanya mendukung satu Job Preference aktif.

Gunakan satu record utama di `jobPreferences`.

### 6.4 Application

Gunakan unique constraint di level aplikasi agar satu job tidak memiliki beberapa application record.

Sebelum membuat application baru, periksa apakah record dengan `jobId` tersebut sudah tersedia.

IndexedDB tidak menyediakan unique constraint untuk `jobId` tanpa membuat index unik tersendiri. Jika memilih unique index, pastikan skema dan proses migrasi mengakomodasi constraint tersebut.

### 6.5 Match Result

Untuk MVP, simpan hasil matching terbaru per kombinasi `jobId` dan `profileId`.

Gunakan `[jobId+profileId]` sebagai compound unique index jika hanya menyimpan satu hasil terbaru.

Jika kelak membutuhkan histori hasil matching, ubah model menjadi beberapa record berdasarkan `calculatedAt` dan jangan mempertahankan unique constraint tersebut.

---

## 7. Job Normalization

Setiap lowongan yang dikumpulkan harus melalui proses normalisasi sebelum disimpan sebagai Job.

### 7.1 Normalization Pipeline

```text
Raw Source Data
      |
      v
Source Adapter
      |
      v
Field Mapping
      |
      v
Data Validation
      |
      v
Normalization
      |
      v
Deduplication
      |
      v
Database Persistence
      |
      v
Matching Engine
```

### 7.2 Normalization Rules

| Field           | Normalization                                                             |
| --------------- | ------------------------------------------------------------------------- |
| Title           | Trim whitespace, normalize casing for comparison                          |
| Company         | Trim whitespace and normalize company name                                |
| Location        | Standardize country and region names when possible                        |
| Employment Type | Map source values to common enum                                          |
| Work Mode       | Map remote, hybrid, and onsite values                                     |
| Experience      | Map source level to common enum                                           |
| Salary          | Normalize numeric values, currency, and period                            |
| Skills          | Normalize skill names and remove duplicates                               |
| URL             | Normalize URL for comparison without removing meaningful query parameters |
| Dates           | Convert valid dates to ISO 8601                                           |

Contoh mapping:

```ts
const employmentTypeMapping = {
	'full-time': 'FULL_TIME',
	'full time': 'FULL_TIME',
	'part-time': 'PART_TIME',
	contract: 'CONTRACT',
	freelance: 'FREELANCE',
	internship: 'INTERNSHIP'
};
```

Mapping tersebut hanya contoh. Adapter harus menangani variasi nilai dan unknown values.

### 7.3 Missing Data

Jika informasi tidak tersedia:

- Gunakan `undefined` untuk field opsional.
- Gunakan `UNKNOWN` untuk enum yang memiliki nilai unknown.
- Jangan membuat nilai default yang seolah-olah berasal dari sumber.
- Jangan mengubah data yang tidak diketahui menjadi `false`.

---

## 8. Deduplication Strategy

Deduplication bertujuan menghindari penyimpanan lowongan yang sama lebih dari satu kali.

### 8.1 Deduplication Priority

Gunakan urutan berikut:

1. Source ID + External ID.
2. Canonical application URL.
3. Normalized company + normalized title + location.
4. Similarity comparison sebagai kandidat duplicate, bukan keputusan otomatis.

### 8.2 Deduplication Key

Contoh:

```ts
function createDeduplicationKey(job: { company: string; title: string; location: string }): string {
	const normalize = (value: string) => value.toLowerCase().trim().replace(/\s+/g, ' ');

	return [normalize(job.company), normalize(job.title), normalize(job.location)].join('|');
}
```

Catatan:

- Key di atas hanya merupakan fallback.
- Jangan mengandalkan company + title + location sebagai bukti pasti bahwa dua lowongan sama.
- Dua lowongan dengan jabatan dan lokasi sama dapat berasal dari posisi atau perusahaan yang berbeda.
- Gunakan `externalId` atau URL sebagai identifier yang lebih kuat jika tersedia.

### 8.3 Duplicate Handling

Jika ditemukan duplicate:

- Jangan membuat Job baru.
- Tambahkan atau perbarui JobSourceRecord.
- Tambahkan source ID ke `sourceIds` jika belum ada.
- Perbarui `lastCollectedAt`.
- Perbarui field yang memang berubah dan memiliki sumber data yang valid.
- Jangan menimpa status pengguna seperti `SAVED` atau `APPLIED`.
- Jangan menghapus catatan application atau notes pengguna.

---

## 9. Matching Data

Matching Engine menggunakan:

1. Candidate Profile
2. Job Preference
3. Normalized Job
4. Matching Rules

Hasilnya disimpan sebagai MatchResult.

### 9.1 Initial Matching Weights

Bobot awal yang diusulkan:

| Category        | Weight |
| --------------- | -----: |
| Skills          |    35% |
| Experience      |    20% |
| Location        |    20% |
| Employment Type |    15% |
| Salary          |    10% |
| Total           |   100% |

Bobot harus didefinisikan dalam satu konfigurasi terpusat dan tidak di-hardcode di berbagai komponen.

### 9.2 Matching Score

```ts
export interface MatchingWeights {
	skills: number;
	experience: number;
	location: number;
	employmentType: number;
	salary: number;
}
```

```ts
export function calculateMatchScore(
	scores: MatchResult['categoryScores'],
	weights: MatchingWeights
): number {
	const totalWeight =
		weights.skills +
		weights.experience +
		weights.location +
		weights.employmentType +
		weights.salary;

	if (totalWeight <= 0) return 0;

	const weightedScore =
		scores.skills * weights.skills +
		scores.experience * weights.experience +
		scores.location * weights.location +
		scores.employmentType * weights.employmentType +
		scores.salary * weights.salary;

	return Math.round(weightedScore / totalWeight);
}
```

Catatan penting:

- Fungsi di atas merupakan formula dasar.
- Penanganan field yang tidak diketahui harus ditentukan oleh matching rules.
- Jangan memberikan skor sempurna hanya karena persyaratan lowongan tidak diketahui.
- Penanganan data unknown harus konsisten dan dapat dijelaskan kepada pengguna.

Detail algoritma harus didefinisikan di `MATCHING_RULES.md`.

---

## 10. Data Validation

Gunakan Zod untuk memvalidasi data pada batas sistem.

Validasi wajib dilakukan ketika:

- Data diterima dari source adapter.
- CV selesai diproses.
- Candidate Profile disimpan.
- Job Preference diperbarui.
- JSON diimpor.
- Data dikirim ke Matching Engine.

Contoh:

```ts
import { z } from 'zod';

export const JobSchema = z.object({
	id: z.string().uuid(),

	title: z.string().min(1),
	company: z.string().min(1),

	description: z.string(),

	applicationUrl: z.string().url(),

	workMode: z.enum(['REMOTE', 'HYBRID', 'ONSITE', 'UNKNOWN']),

	employmentType: z.enum([
		'FULL_TIME',
		'PART_TIME',
		'CONTRACT',
		'FREELANCE',
		'INTERNSHIP',
		'TEMPORARY',
		'UNKNOWN'
	]),

	status: z.enum([
		'NEW',
		'SAVED',
		'INTERESTED',
		'APPLIED',
		'INTERVIEW',
		'REJECTED',
		'NOT_INTERESTED'
	])
});
```

Implementasi final harus memvalidasi seluruh field yang didefinisikan dalam entity terkait, bukan hanya field contoh di atas.

Hindari menggunakan `any`. Gunakan `unknown` untuk data eksternal yang belum divalidasi.

---

## 11. Database Versioning & Migration

Gunakan Dexie versioning untuk mengelola perubahan database.

Contoh:

```ts
this.version(1).stores({
	jobs: 'id, status, company, title',
	resumes: 'id, version, isActive'
});

this.version(2)
	.stores({
		jobs: 'id, status, company, title, isActive',
		resumes: 'id, version, isActive'
	})
	.upgrade(async (transaction) => {
		const jobs = transaction.table('jobs');

		await jobs.toCollection().modify((job) => {
			if (job.isActive === undefined) {
				job.isActive = true;
			}
		});
	});
```

Ketentuan:

- Jangan mengubah schema database yang sudah dirilis tanpa migration.
- Setiap perubahan struktur harus menambah versi database.
- Migration harus aman terhadap data pengguna.
- Jangan menghapus field atau data lama tanpa strategi migrasi.
- Test migration menggunakan database versi sebelumnya.
- Pertahankan kompatibilitas import/export jika format data berubah.

---

## 12. Import & Export

Aplikasi wajib menyediakan backup data pengguna.

### 12.1 Export Format

Gunakan format JSON dengan metadata versi.

```ts
export interface JobFinderExport {
	metadata: {
		appName: 'Job Finder';
		formatVersion: number;
		exportedAt: string;
		appVersion: string;
	};

	data: {
		jobs: Job[];
		jobSourceRecords: JobSourceRecord[];

		candidateProfiles: CandidateProfile[];
		resumes: ResumeExportMetadata[];

		jobPreferences: JobPreference[];

		jobSources: JobSource[];
		matchResults: MatchResult[];

		applications: Application[];

		collectionRuns: CollectionRun[];
		collectionErrors: CollectionError[];
	};
}
```

Resume metadata:

```ts
export interface ResumeExportMetadata {
	id: string;
	name: string;
	fileName: string;
	fileType: 'PDF' | 'DOCX';
	fileSize: number;
	version: number;
	createdAt: string;
	updatedAt: string;
	isActive: boolean;
	extractedText?: string;
}
```

### 12.2 Resume File Handling

JSON tidak dapat menyimpan Blob secara langsung.

Untuk backup yang mencakup file CV:

- Gunakan format ZIP yang berisi `backup.json` dan file CV asli.
- Simpan referensi file CV menggunakan `resumeId`.
- Saat import, validasi file dan hubungkan kembali ke resume yang sesuai.

Jika MVP hanya menyediakan JSON export, dokumentasikan bahwa file CV binary tidak termasuk dalam backup.

Jangan mengklaim backup lengkap jika file CV tidak ikut diekspor.

### 12.3 Import Validation

Sebelum import:

1. Parse JSON.
2. Validasi format dan `formatVersion`.
3. Validasi setiap entity menggunakan Zod.
4. Periksa relasi antarentitas.
5. Periksa duplicate IDs.
6. Tampilkan ringkasan data yang akan diimpor.
7. Minta konfirmasi pengguna.
8. Jalankan import dalam satu transaction jika memungkinkan.
9. Laporkan hasil import.

Jangan menghapus seluruh database pengguna secara otomatis saat melakukan import.

### 12.4 Import Strategy

MVP menggunakan strategi merge:

- Record baru ditambahkan.
- Record dengan ID yang sama mengikuti aturan konflik yang jelas.
- Jangan menimpa data pengguna yang lebih baru tanpa konfirmasi.
- Relasi yang tidak valid harus ditolak atau dilaporkan.
- Pengguna harus diberi pilihan backup sebelum operasi restore yang berpotensi mengganti data.

### 12.5 Implementation (M12)

Code: `src/lib/features/manage-data/`.

- **Formats:** `job-finder-backup-<date>.zip` contains `backup.json` and `cv/<resumeId>.<pdf|docx>` (the original files, uncompressed). `job-finder-data-<date>.json` has the same data without CV files. `metadata.includesCvFiles` says which is which, and the import preview warns when CV files are missing.
- **Validation:** the file is checked for size and ZIP structure; only `backup.json` and `cv/*` entries of at most 10 MB are extracted. Then `appName` and `formatVersion` are checked (a newer version is refused), and every record is validated with its entity's Zod schema, plus duplicate ids and relations.
- **Merge rules:**
  - New ids are added. For an id already stored, the newer `updatedAt` wins, and the stored record is kept when it is newer ("kept yours").
  - Sources are matched by platform, because every install seeds its own ids, and references are rewritten.
  - A posting stored again under another id (same source + external ID or original URL) is merged into the stored job: the newer collected data wins, the backup's user status is restored where the stored job is still `NEW`, and sources are combined.
  - An existing profile, preference set, application per job or match per job and profile is never replaced by a different record.
  - References to a CV that is not restored are cleared.
- **Writing:** the plan is made again at apply time, while holding the data lock that collection also uses, and written in one transaction, so a failure writes nothing.

---

## 13. Data Integrity Rules

Aturan integritas yang wajib dipatuhi:

1. Setiap entity memiliki UUID.
2. Semua timestamp menggunakan ISO 8601 UTC.
3. Job tidak boleh dihapus ketika masih memiliki application record.
4. Setiap Application harus memiliki `jobId` valid.
5. Setiap MatchResult harus memiliki `jobId` dan `profileId` valid.
6. Setiap JobSourceRecord harus memiliki `jobId` dan `sourceId` valid.
7. Resume aktif harus merujuk ke resume yang tersedia.
8. Job status tidak boleh berubah akibat proses collection tanpa alasan yang valid.
9. Data pengguna tidak boleh tertimpa oleh data hasil scraping.
10. Informasi yang tidak diketahui tidak boleh direkayasa.
11. Setiap proses collection harus memiliki status akhir.
12. Kesalahan satu source tidak boleh merusak data source lainnya.

Gunakan Dexie transactions untuk operasi yang mengubah beberapa tabel sekaligus.

---

## 14. Data Retention & Cleanup

Untuk menjaga ukuran IndexedDB tetap terkendali:

- Jangan menyimpan raw response yang sangat besar jika tidak diperlukan.
- Simpan hanya informasi source yang relevan untuk provenance dan debugging.
- Sediakan opsi untuk membersihkan collection history lama.
- Jangan otomatis menghapus job yang sudah disimpan atau memiliki application.
- Jangan otomatis menghapus CV yang sedang digunakan.
- Berikan konfirmasi sebelum menghapus data penting.
- Penghapusan harus mempertimbangkan relasi antarentitas.

---

## 15. Performance Considerations

- Gunakan pagination atau incremental loading untuk daftar job.
- Gunakan IndexedDB indexes untuk pencarian dan filtering yang umum.
- Hindari membaca seluruh database setiap kali halaman dibuka.
- Gunakan bulk operations untuk proses collection.
- Gunakan transaction untuk operasi multi-table.
- Hindari menyimpan hasil perhitungan yang bisa dihitung ulang tanpa alasan.
- Simpan MatchResult terbaru agar halaman Best Matches tidak harus menghitung seluruh job setiap kali dibuka.
- Hindari duplikasi data besar seperti file CV dan deskripsi lowongan.

---

## 16. Testing Requirements

Setiap entity dan database operation harus memiliki test.

### Unit Tests

- UUID generation
- Timestamp generation
- Job normalization
- Deduplication
- Matching score calculation
- Zod validation
- Application status mapping
- Import/export serialization

### Database Tests

- Create Job
- Update Job
- Delete Job
- Create JobSourceRecord
- Create Application
- Update Application status
- Save Candidate Profile
- Save Resume Blob
- Save MatchResult
- Collection Run lifecycle
- Transaction rollback
- Database migration

### Import/Export Tests

- Export valid data
- Import valid backup
- Reject malformed JSON
- Reject unsupported format version
- Handle duplicate IDs
- Handle invalid relationships
- Preserve user data during merge
- Restore Resume files when using ZIP backup

Gunakan fake IndexedDB atau lingkungan test yang kompatibel dengan Dexie.

---

## 17. Implementation Rules for Claude Code

Claude Code wajib mengikuti aturan berikut:

1. Gunakan struktur entity yang didefinisikan dalam dokumen ini.
2. Jangan membuat struktur data alternatif tanpa alasan teknis yang jelas.
3. Jangan menggunakan `any` untuk domain types.
4. Gunakan Zod untuk validasi data eksternal.
5. Gunakan UUID sebagai primary identifier.
6. Gunakan ISO 8601 UTC untuk timestamp.
7. Gunakan IndexedDB melalui Dexie untuk seluruh data utama.
8. Gunakan localStorage hanya untuk preferensi ringan.
9. Pisahkan TypeScript types, Zod schemas, dan database schema.
10. Gunakan Dexie migrations untuk perubahan database.
11. Gunakan transaction untuk operasi multi-table.
12. Jangan menghapus atau menimpa data pengguna secara tidak sengaja.
13. Jangan menyimpan credentials atau private tokens di browser storage.
14. Jangan membuat mock data sebagai data produksi.
15. Jangan mengimplementasikan semua entity sekaligus tanpa mengikuti roadmap.
16. Buat unit test dan database test untuk operasi penting.
17. Jika menemukan konflik dengan `PRD.md`, `TECH_STACK.md`, atau `ARCHITECTURE.md`, laporkan konflik tersebut sebelum mengubah kontrak data.

---

## 18. Related Documentation

Dokumen ini harus digunakan bersama:

- `PRD.md` — Product requirements dan fitur aplikasi.
- `TECH_STACK.md` — Teknologi yang digunakan.
- `ARCHITECTURE.md` — Struktur aplikasi dan aturan arsitektur.
- `JOB_FINDER_APP_FLOW.md` — Alur pengguna dan aplikasi.
- `MATCHING_RULES.md` — Aturan perhitungan kecocokan lowongan.
- `COLLECTION_STRATEGY.md` — Strategi pengumpulan data dari setiap sumber.
- `API_CONTRACTS.md` — Kontrak komunikasi internal antar-modul jika diperlukan.

## 19. Final Notes

Dokumen ini merupakan kontrak data utama untuk MVP Job Finder.

Implementasi harus mengutamakan:

- Data consistency
- Local-first persistence
- Data integrity
- Safe migrations
- Reliable import/export
- Explainable matching
- Extensibility

Jangan menambahkan kompleksitas yang belum dibutuhkan MVP. Namun, setiap keputusan implementasi harus tetap menjaga kompatibilitas dengan pengembangan fitur berikutnya.
