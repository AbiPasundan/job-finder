import { createRepository } from '#shared/lib/database';
import { jobSourceSchema, type JobSource, type JobSourceSlug } from '../model/job-source.schema';

const sources = createRepository<JobSource>('jobSources', jobSourceSchema);

export const jobSourceRepository = {
	...sources,
	findBySlug: async (slug: JobSourceSlug) =>
		(await sources.query((table) => table.where('slug').equals(slug).toArray()))[0]
};
