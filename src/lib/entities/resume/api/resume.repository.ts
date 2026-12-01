import { createRepository, runInTransaction } from '#shared/lib/database';
import { resumeSchema, type Resume } from '../model/resume.schema';

const resumes = createRepository<Resume>('resumes', resumeSchema);

export const resumeRepository = {
	...resumes,
	/** Newest version first. */
	listByVersion: () => resumes.query((table) => table.orderBy('version').reverse().toArray()),
	getActiveResume: async () => (await resumes.getAll()).find((resume) => resume.isActive),
	/** The version number the next uploaded CV receives. */
	getNextVersion: async () => {
		const [latest] = await resumes.query((table) =>
			table.orderBy('version').reverse().limit(1).toArray()
		);
		return (latest?.version ?? 0) + 1;
	},
	/** Makes one CV the active version and deactivates every other one. */
	activate: (id: string) =>
		runInTransaction('rw', ['resumes'], async () => {
			for (const resume of await resumes.getAll()) {
				if (resume.isActive !== (resume.id === id)) {
					await resumes.update(resume.id, { isActive: resume.id === id });
				}
			}
		})
};
