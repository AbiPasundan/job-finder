import { strToU8, zipSync } from 'fflate';
import { applicationRepository } from '#entities/application';
import { candidateProfileRepository } from '#entities/candidate-profile';
import { collectionErrorRepository, collectionRunRepository } from '#entities/collection-run';
import { jobRepository, jobSourceRecordRepository } from '#entities/job';
import { jobPreferenceRepository } from '#entities/job-preference';
import { jobSourceRepository } from '#entities/job-source';
import { matchResultRepository } from '#entities/match-result';
import { resumeRepository, type Resume } from '#entities/resume';
import { APP_NAME, APP_VERSION } from '#shared/config';

/** Bump when the backup layout changes; older versions stay importable (DATA_MODEL.md §12.1). */
export const BACKUP_FORMAT_VERSION = 1;
export const BACKUP_JSON_NAME = 'backup.json';
export const CV_FOLDER = 'cv/';

/** A CV without its file: JSON cannot hold the Blob (DATA_MODEL.md §12.1). */
export type ResumeExportMetadata = Omit<Resume, 'fileBlob'>;

export interface BackupMetadata {
	appName: typeof APP_NAME;
	formatVersion: number;
	exportedAt: string;
	appVersion: string;
	/** True only in a ZIP backup that contains the original CV files. */
	includesCvFiles: boolean;
}

export const cvFileName = (resume: Pick<Resume, 'id' | 'fileType'>) =>
	`${CV_FOLDER}${resume.id}.${resume.fileType.toLowerCase()}`;

async function collectData() {
	const [
		jobs,
		jobSourceRecords,
		candidateProfiles,
		resumes,
		jobPreferences,
		jobSources,
		matchResults,
		applications,
		collectionRuns,
		collectionErrors
	] = await Promise.all([
		jobRepository.getAll(),
		jobSourceRecordRepository.getAll(),
		candidateProfileRepository.getAll(),
		resumeRepository.getAll(),
		jobPreferenceRepository.getAll(),
		jobSourceRepository.getAll(),
		matchResultRepository.getAll(),
		applicationRepository.getAll(),
		collectionRunRepository.getAll(),
		collectionErrorRepository.getAll()
	]);
	return {
		resumes,
		data: {
			jobs,
			jobSourceRecords,
			candidateProfiles,
			resumes: resumes.map(({ fileBlob: _file, ...metadata }): ResumeExportMetadata => metadata),
			jobPreferences,
			jobSources,
			matchResults,
			applications,
			collectionRuns,
			collectionErrors
		}
	};
}

export type BackupData = Awaited<ReturnType<typeof collectData>>['data'];

const metadata = (includesCvFiles: boolean, now: Date): BackupMetadata => ({
	appName: APP_NAME,
	formatVersion: BACKUP_FORMAT_VERSION,
	exportedAt: now.toISOString(),
	appVersion: APP_VERSION,
	includesCvFiles
});

/** Everything except the CV files themselves, as JSON. */
export async function createJsonExport(now = new Date()): Promise<Blob> {
	const { data } = await collectData();
	return new Blob([JSON.stringify({ metadata: metadata(false, now), data }, null, 2)], {
		type: 'application/json'
	});
}

/**
 * Complete backup: `backup.json` plus every CV file under `cv/<resumeId>.<ext>`
 * (DATA_MODEL.md §12.2). PDF and DOCX are already compressed, so they are stored as they are.
 */
export async function createZipBackup(now = new Date()): Promise<Blob> {
	const { data, resumes } = await collectData();
	const files: Record<string, Uint8Array | [Uint8Array, { level: 0 }]> = {
		[BACKUP_JSON_NAME]: strToU8(JSON.stringify({ metadata: metadata(true, now), data }))
	};
	for (const resume of resumes) {
		files[cvFileName(resume)] = [new Uint8Array(await resume.fileBlob.arrayBuffer()), { level: 0 }];
	}
	return new Blob([zipSync(files, { mtime: now })], { type: 'application/zip' });
}

/** `job-finder-backup-2026-11-27.zip` */
export const backupFileName = (extension: 'zip' | 'json', now = new Date()) =>
	`job-finder-${extension === 'zip' ? 'backup' : 'data'}-${now.toISOString().slice(0, 10)}.${extension}`;
