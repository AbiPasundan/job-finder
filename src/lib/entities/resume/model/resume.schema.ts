import { z } from 'zod';
import { baseEntitySchema } from '#shared/lib/validation';

export const RESUME_FILE_TYPES = ['PDF', 'DOCX'] as const;
export const RESUME_ANALYSIS_STATUSES = ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED'] as const;

/** An uploaded CV; the file itself is kept as a Blob in IndexedDB (DATA_MODEL.md §4.4). */
export const resumeSchema = baseEntitySchema.extend({
	name: z.string().trim().min(1),
	fileName: z.string().trim().min(1),
	fileType: z.enum(RESUME_FILE_TYPES),
	fileSize: z.number().int().nonnegative(),
	fileBlob: z.instanceof(Blob),
	extractedText: z.string().optional(),
	analysisStatus: z.enum(RESUME_ANALYSIS_STATUSES),
	analysisError: z.string().optional(),
	profileSnapshot: z
		.object({
			fullName: z.string().optional(),
			headline: z.string().optional(),
			skills: z.array(z.string()),
			experienceSummary: z.string().optional()
		})
		.optional(),
	version: z.number().int().positive(),
	isActive: z.boolean()
});
export type Resume = z.infer<typeof resumeSchema>;
