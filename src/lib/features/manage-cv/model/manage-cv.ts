import { candidateProfileRepository } from '#entities/candidate-profile';
import { resumeRepository } from '#entities/resume';
import { runInTransaction } from '#shared/lib/database';

/** Makes a CV the active version and points the profile at it. */
export function activateCv(id: string): Promise<void> {
	return runInTransaction('rw', ['resumes', 'candidateProfiles'], async () => {
		await resumeRepository.activate(id);
		const profile = await candidateProfileRepository.getActive();
		if (profile && profile.activeResumeId !== id) {
			await candidateProfileRepository.update(profile.id, { activeResumeId: id });
		}
	});
}

/**
 * Deletes a CV version. The profile and applications keep their data and only lose the
 * reference (see `relations.ts`); no other version is activated automatically.
 */
export function deleteCv(id: string): Promise<void> {
	return resumeRepository.remove(id);
}

export function formatFileSize(bytes: number): string {
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
	return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
