import { createRepository } from '#shared/lib/database';
import { applicationSchema, type Application } from '../model/application.schema';

const applications = createRepository<Application>('applications', applicationSchema);

export const applicationRepository = {
	...applications,
	/** A job has at most one application (unique `jobId` index, DATA_MODEL.md §6.4). */
	findByJob: async (jobId: string) =>
		(await applications.query((table) => table.where('jobId').equals(jobId).toArray()))[0]
};
