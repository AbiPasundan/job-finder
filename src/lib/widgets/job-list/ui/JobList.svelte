<script lang="ts">
	import { resolve } from '$app/paths';
	import { JobCard, type Job } from '#entities/job';
	import { SaveJobButton } from '#features/save-job';

	interface Props {
		jobs: Job[];
		/** Source entity id → display name. */
		sourceNames: ReadonlyMap<string, string>;
		/** Job id → match score, for jobs that have a match result. */
		scores?: ReadonlyMap<string, number>;
		onchange: (job: Job) => void;
	}

	let { jobs, sourceNames, scores = new Map(), onchange }: Props = $props();
</script>

<ul aria-label="Jobs" class="flex flex-col gap-3">
	{#each jobs as job (job.id)}
		<li>
			<JobCard
				{job}
				href={resolve('/jobs/[id]', { id: job.id })}
				sourceNames={job.sourceIds.map((id) => sourceNames.get(id) ?? 'Unknown source')}
				score={scores.get(job.id)}
			>
				{#snippet actions()}<SaveJobButton {job} {onchange} />{/snippet}
			</JobCard>
		</li>
	{/each}
</ul>
