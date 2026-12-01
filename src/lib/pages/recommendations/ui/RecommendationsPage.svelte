<script lang="ts">
	import Sparkles from '@lucide/svelte/icons/sparkles';
	import { untrack } from 'svelte';
	import { resolve } from '$app/paths';
	import { MatchBadge } from '#entities/match-result';
	import { matching } from '#features/calculate-job-match';
	import { collection } from '#features/collect-jobs';
	import { getUserMessage } from '#shared/lib/errors';
	import { Button, Card, EmptyState, ErrorState, LoadingState, PageHeader } from '#shared/ui';
	import { loadRecommendations, type RecommendationsData } from '../model/load-recommendations';

	let data = $state<RecommendationsData>();
	let loadError = $state<string>();

	async function load() {
		loadError = undefined;
		try {
			data = await loadRecommendations();
		} catch (error) {
			console.error('[recommendations] Failed to load', error);
			loadError = getUserMessage(error);
		}
	}

	// Refreshes after every collection run and match recalculation, and on first render.
	$effect(() => {
		void collection.lastRun?.completedAt;
		void matching.completedAt;
		untrack(load);
	});

	const empty = $derived.by(() => {
		if (!data) return undefined;
		if (!data.hasProfile)
			return {
				title: 'Add your profile first',
				description: 'Recommendations are matched against your CV profile.',
				href: '/cv' as const,
				label: 'Go to My CV'
			};
		if (data.totalJobs === 0)
			return {
				title: 'No jobs collected yet',
				description: 'Collect jobs from your sources so they can be matched to your profile.',
				href: '/sources' as const,
				label: 'Review sources'
			};
		if (data.scoredCount === 0)
			return {
				title: matching.running ? 'Calculating matches…' : 'No matches calculated yet',
				description: 'Jobs are being matched against your profile. Check back shortly.',
				href: '/discover' as const,
				label: 'Browse jobs'
			};
		return {
			title: 'No job matches well enough yet',
			description: `${data.scoredCount} jobs were scored, but none reach your minimum match score of ${data.minimumScore} while sharing at least one of your skills, without exclusions or eligibility blockers.`,
			href: '/preferences' as const,
			label: 'Adjust preferences'
		};
	});
</script>

<svelte:head>
	<title>Recommendations · Job Finder</title>
</svelte:head>

<PageHeader
	title="Recommendations"
	subtitle="Jobs ranked by how well they match your CV and preferences."
/>

{#if loadError}
	<Card><ErrorState message={loadError} onretry={load} /></Card>
{:else if !data}
	<LoadingState label="Loading recommendations…" />
{:else if data.recommendations.length === 0 && empty}
	<Card>
		<EmptyState icon={Sparkles} title={empty.title} description={empty.description}>
			{#snippet action()}
				<Button href={resolve(empty.href)} variant="outline">{empty.label}</Button>
			{/snippet}
		</EmptyState>
	</Card>
{:else}
	<Card>
		<ul aria-label="Recommended jobs" class="flex flex-col divide-y divide-border">
			{#each data.recommendations as { job, match } (job.id)}
				<li class="flex items-center justify-between gap-3 py-3">
					<div class="min-w-0">
						<a
							href={resolve('/jobs/[id]', { id: job.id })}
							class="font-medium text-foreground hover:underline">{job.title}</a
						>
						<p class="truncate text-sm text-secondary">{job.company}</p>
					</div>
					<MatchBadge result={match} />
				</li>
			{/each}
		</ul>
	</Card>
{/if}
