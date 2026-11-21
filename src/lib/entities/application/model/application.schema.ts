import { z } from 'zod';
import {
	applicationStatusSchema,
	baseEntitySchema,
	idSchema,
	timestampSchema
} from '#shared/lib/validation';

export const APPLICATION_EVENT_TYPES = [
	'APPLIED',
	'INTERVIEW',
	'OFFER',
	'REJECTED',
	'WITHDRAWN',
	'NOTE'
] as const;

export const applicationEventSchema = z.object({
	id: idSchema,
	type: z.enum(APPLICATION_EVENT_TYPES),
	date: timestampSchema,
	description: z.string().optional()
});
export type ApplicationEvent = z.infer<typeof applicationEventSchema>;

/** The application history of one job; at most one per job (DATA_MODEL.md §4.8, §6.4). */
export const applicationSchema = baseEntitySchema.extend({
	jobId: idSchema,
	status: applicationStatusSchema,
	appliedAt: timestampSchema.optional(),
	resumeId: idSchema.optional(),
	notes: z.string().optional(),
	contacts: z
		.array(
			z.object({
				name: z.string().optional(),
				email: z.email().optional(),
				role: z.string().optional()
			})
		)
		.optional(),
	events: z.array(applicationEventSchema)
});
export type Application = z.infer<typeof applicationSchema>;
