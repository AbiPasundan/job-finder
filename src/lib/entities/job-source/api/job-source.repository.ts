import { createRepository } from '#shared/lib/database';
import {
	JOB_SOURCE_SLUGS,
	jobSourceSchema,
	type JobSource,
	type JobSourceSlug
} from '../model/job-source.schema';
import { SOURCE_CATALOG } from '../model/source-catalog';

const sources = createRepository<JobSource>('jobSources', jobSourceSchema);

async function findBySlug(slug: JobSourceSlug): Promise<JobSource | undefined> {
	return (await sources.query((table) => table.where('slug').equals(slug).toArray()))[0];
}

/**
 * Creates the configuration of every catalog source that is not stored yet and returns all of
 * them in catalog order. Existing configurations are never changed.
 */
async function ensureDefaults(): Promise<JobSource[]> {
	const stored = new Map((await sources.getAll()).map((source) => [source.slug, source]));
	const result: JobSource[] = [];
	for (const slug of JOB_SOURCE_SLUGS) {
		const existing = stored.get(slug);
		if (existing) {
			result.push(existing);
			continue;
		}
		const definition = SOURCE_CATALOG[slug];
		try {
			result.push(
				await sources.create({
					name: definition.name,
					slug,
					status: !definition.isSupported
						? 'UNAVAILABLE'
						: definition.enabledByDefault
							? 'ACTIVE'
							: 'PAUSED',
					isEnabled: definition.isSupported && definition.enabledByDefault,
					configuration: { searchKeywords: [], locations: [] }
				})
			);
		} catch (error) {
			// Another tab seeded it first (unique slug index): use the stored one.
			const concurrent = await findBySlug(slug);
			if (!concurrent) throw error;
			result.push(concurrent);
		}
	}
	return result;
}

export const jobSourceRepository = { ...sources, findBySlug, ensureDefaults };
