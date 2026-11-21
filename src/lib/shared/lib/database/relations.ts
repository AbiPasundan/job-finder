import type { TableName } from './schema';

export interface Relation {
	parent: TableName;
	child: TableName;
	/** Field of the child that holds the parent id. */
	key: string;
	/**
	 * What happens to children when the parent is removed: `restrict` refuses the removal,
	 * `cascade` removes them too, `detach` clears the reference and keeps the child.
	 */
	onDelete: 'restrict' | 'cascade' | 'detach';
	/** Shown to the user when a `restrict` relation blocks a removal. */
	message?: string;
}

/** Referential integrity rules of DATA_MODEL.md §13, enforced by the repositories on removal. */
export const RELATIONS: Relation[] = [
	{
		parent: 'jobs',
		child: 'applications',
		key: 'jobId',
		onDelete: 'restrict',
		message: 'This job has an application record. Delete the application first.'
	},
	{ parent: 'jobs', child: 'matchResults', key: 'jobId', onDelete: 'cascade' },
	{ parent: 'jobs', child: 'jobSourceRecords', key: 'jobId', onDelete: 'cascade' },
	{ parent: 'candidateProfiles', child: 'matchResults', key: 'profileId', onDelete: 'cascade' },
	{
		parent: 'collectionRuns',
		child: 'collectionErrors',
		key: 'collectionRunId',
		onDelete: 'cascade'
	},
	{ parent: 'resumes', child: 'applications', key: 'resumeId', onDelete: 'detach' },
	{ parent: 'resumes', child: 'candidateProfiles', key: 'activeResumeId', onDelete: 'detach' }
];
