import { applicationRepository } from '#entities/application';
import { collectionRunRepository } from '#entities/collection-run';
import { jobRepository } from '#entities/job';
import { matchResultRepository } from '#entities/match-result';
import { resumeRepository } from '#entities/resume';
import { db } from '#shared/lib/database';

/** Prefix of every localStorage key the app writes. */
export const LOCAL_STORAGE_PREFIX = 'job-finder:';

export interface StorageInfo {
	counts: {
		jobs: number;
		applications: number;
		resumes: number;
		matchResults: number;
		collectionRuns: number;
	};
	/** Bytes used and available for this site, when the browser reports them. */
	usage?: number;
	quota?: number;
}

export async function getStorageInfo(): Promise<StorageInfo> {
	const [jobs, applications, resumes, matchResults, collectionRuns, estimate] = await Promise.all([
		jobRepository.count(),
		applicationRepository.count(),
		resumeRepository.count(),
		matchResultRepository.count(),
		collectionRunRepository.count(),
		// Not every browser offers an estimate; the counts are shown either way.
		globalThis.navigator?.storage?.estimate?.().catch(() => undefined)
	]);
	return {
		counts: { jobs, applications, resumes, matchResults, collectionRuns },
		usage: estimate?.usage,
		quota: estimate?.quota
	};
}

/** "12.4 MB"; binary units, as browsers report storage. */
export function formatBytes(bytes: number): string {
	const units = ['B', 'KB', 'MB', 'GB'];
	let value = bytes;
	let unit = 0;
	while (value >= 1024 && unit < units.length - 1) {
		value /= 1024;
		unit += 1;
	}
	return `${unit === 0 ? value : value.toFixed(1)} ${units[unit]}`;
}

/**
 * Deletes every piece of Job Finder data in this browser: the IndexedDB database and the app's
 * localStorage keys. Irreversible; callers must get explicit confirmation and reload afterwards.
 */
export async function resetAllData(): Promise<void> {
	await db.delete();
	const storage = globalThis.localStorage;
	if (!storage) return;
	const keys = Array.from({ length: storage.length }, (_, index) => storage.key(index)).filter(
		(key): key is string => key?.startsWith(LOCAL_STORAGE_PREFIX) ?? false
	);
	for (const key of keys) storage.removeItem(key);
}
