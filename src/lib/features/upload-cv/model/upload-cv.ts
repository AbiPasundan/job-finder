import { candidateProfileRepository, type ExtractedProfile } from '#entities/candidate-profile';
import { resumeRepository, type Resume } from '#entities/resume';
import { runInTransaction } from '#shared/lib/database';
import { validateCvFile } from '#shared/lib/file';
import { extractCvText } from '../lib/extract-text';
import { parseCvText } from '../lib/parse-cv';

export const NO_TEXT_MESSAGE =
	'No text could be read from this CV. Scanned or image-only files are not supported; fill in your profile manually.';

export interface UploadResult {
	resume: Resume;
	/** Suggestions for the profile form; absent when no text could be read. */
	extracted?: ExtractedProfile;
}

/**
 * Validates, reads and stores a CV as the new active version. Nothing is written unless the file
 * is valid and readable, so a failed upload leaves the previous CV untouched (ERROR_HANDLING §7).
 * The profile itself is not changed: extracted data only fills the form for review.
 */
export async function uploadCv(file: File): Promise<UploadResult> {
	const fileType = await validateCvFile(file);
	const text = await extractCvText(file, fileType);
	const extracted = text ? parseCvText(text) : undefined;

	const resume = await runInTransaction('rw', ['resumes', 'candidateProfiles'], async () => {
		const created = await resumeRepository.create({
			name: file.name.replace(/\.(pdf|docx)$/i, ''),
			fileName: file.name,
			fileType,
			fileSize: file.size,
			fileBlob: file,
			extractedText: text || undefined,
			analysisStatus: extracted ? 'COMPLETED' : 'FAILED',
			analysisError: extracted ? undefined : NO_TEXT_MESSAGE,
			profileSnapshot: extracted && {
				fullName: extracted.fullName,
				headline: extracted.headline,
				skills: extracted.skills.map((skill) => skill.name),
				experienceSummary:
					extracted.workExperiences
						.map((item) => [item.position, item.company].filter(Boolean).join(' at '))
						.join('; ') || undefined
			},
			version: await resumeRepository.getNextVersion(),
			isActive: false
		});
		await resumeRepository.activate(created.id);

		const profile = await candidateProfileRepository.getActive();
		if (profile)
			await candidateProfileRepository.update(profile.id, { activeResumeId: created.id });
		return { ...created, isActive: true };
	});

	return { resume, extracted };
}
