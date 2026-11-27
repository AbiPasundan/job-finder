<script lang="ts">
	import { resolve } from '$app/paths';
	import { JobCard, type Job } from '#entities/job';
	import { MatchBadge, type MatchResult } from '#entities/match-result';
	import { SaveJobButton } from '#features/save-job';

	interface Props {
		jobs: Job[];
		/** Source entity id → display name. */
		sourceNames: ReadonlyMap<string, string>;
		/** Job id → match result, for jobs that have one. */
		matches?: ReadonlyMap<string, MatchResult>;
		onchange: (job: Job) => void;
	}

	let { jobs, sourceNames, matches = new Map(), onchange }: Props = $props();
</script>

<ul aria-label="Jobs" class="flex flex-col gap-3">
	{#each jobs as job (job.id)}
		<li>
			<JobCard
				{job}
				href={resolve('/jobs/[id]', { id: job.id })}
				sourceNames={job.sourceIds.map((id) => sourceNames.get(id) ?? 'Unknown source')}
			>
				{#snippet match()}
					{@const result = matches.get(job.id)}
					{#if result}<MatchBadge {result} />{/if}
				{/snippet}
				{#snippet actions()}<SaveJobButton {job} {onchange} />{/snippet}
			</JobCard>
		</li>
	{/each}
</ul>
