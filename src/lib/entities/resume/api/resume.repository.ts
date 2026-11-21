import { createRepository } from '#shared/lib/database';
import { resumeSchema, type Resume } from '../model/resume.schema';

const resumes = createRepository<Resume>('resumes', resumeSchema);

export const resumeRepository = {
	...resumes,
	/** Newest version first. */
	listByVersion: () => resumes.query((table) => table.orderBy('version').reverse().toArray())
};
