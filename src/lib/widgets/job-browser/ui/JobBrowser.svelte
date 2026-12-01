<script lang="ts">
	import SearchX from '@lucide/svelte/icons/search-x';
	import { untrack, type Snippet } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { candidateProfileRepository } from '#entities/candidate-profile';
	import { JobCard, jobRepository, resolveTargetRoles, type Job } from '#entities/job';
	import { jobPreferenceRepository } from '#entities/job-preference';
	import { jobSourceRepository, SOURCE_CATALOG } from '#entities/job-source';
	import { isSoftSkill } from '#entities/skill';
	import { MatchBadge, matchResultRepository, type MatchResult } from '#entities/match-result';
	import { matching } from '#features/calculate-job-match';
	import { collection } from '#features/collect-jobs';
	import { SaveJobButton } from '#features/save-job';
	import {
		DEFAULT_JOB_QUERY,
		JobFilters,
		isFiltered,
		parseJobQuery,
		searchJobs,
		serializeJobQuery,
		type JobQuery
	} from '#features/search-jobs';
	import { uiPreferences } from '#shared/config';
	import { getUserMessage } from '#shared/lib/errors';
	import type { JobStatus } from '#shared/types';
	import { Button, Card, EmptyState, ErrorState, LoadMore, LoadingState } from '#shared/ui';

	interface Props {
		/** Route whose URL holds the query. */
		path: '/discover' | '/saved';
		/** Statuses the list is limited to, e.g. saved jobs only; hides the status filter. */
		fixedStatuses?: JobStatus[];
		/** Shown when there are no jobs at all in this list. */
		empty: Snippet;
	}

	let { path, fixedStatuses, empty }: Props = $props();

	const pageSize = uiPreferences.read().jobListPageSize;
	const query = $derived(parseJobQuery(page.url.searchParams));
	// Saved and applied lists show everything the user kept, whether it fits or not.
	const effective = (current: JobQuery): JobQuery =>
		fixedStatuses ? { ...current, statuses: fixedStatuses, matchRoles: false } : current;

	let loading = $state(true);
	let loadingMore = $state(false);
	let loadError = $state<string>();
	let ids = $state<string[]>([]);
	let jobs = $state<Job[]>([]);
	let totalJobs = $state(0);
	let countries = $state<string[]>([]);
	let sources = $state<{ id: string; name: string }[]>([]);
	let matches = $state<Map<string, MatchResult>>(new Map());
	let targetRoles = $state<string[]>([]);
	let technicalSkills = $state<string[]>([]);
	const scores = $derived(
		new Map(
			[...matches].flatMap(([jobId, result]) =>
				result.score === null ? [] : [[jobId, result.score] as const]
			)
		)
	);
	const sourceNames = $derived(new Map(sources.map((source) => [source.id, source.name])));

	async function loadContext() {
		const [allSources, profile, preference] = await Promise.all([
			jobSourceRepository.getAll(),
			candidateProfileRepository.getActive(),
			jobPreferenceRepository.getActive()
		]);
		targetRoles = resolveTargetRoles(preference?.targetRoles, profile?.headline);
		technicalSkills = (profile?.skills ?? [])
			.map((skill) => skill.name)
			.filter((name) => !isSoftSkill(name));
		// Restricted sources never have jobs, so they are not offered as a filter.
		sources = allSources
			.filter((source) => SOURCE_CATALOG[source.slug].isSupported)
			.map(({ id, name }) => ({ id, name }));
		const results = profile ? await matchResultRepository.listByProfile(profile.id) : [];
		matches = new Map(results.map((result) => [result.jobId, result]));
	}

	// Each search gets a number; a slower, older search never overwrites a newer one.
	let searchId = 0;
	async function search(current: JobQuery) {
		const id = ++searchId;
		loading = true;
		loadError = undefined;
		try {
			await loadContext();
			const [result, total] = await Promise.all([
				searchJobs(effective(current), scores, {
					targetRoles,
					skills: technicalSkills,
					excludedJobIds: new Set(
						[...matches.values()]
							.filter((result) => result.exclusionReasons.length > 0)
							.map((result) => result.jobId)
					)
				}),
				fixedStatuses ? jobRepository.countByStatus(fixedStatuses) : jobRepository.count()
			]);
			const firstPage = await jobRepository.getMany(result.ids.slice(0, pageSize));
			if (id !== searchId) return;
			ids = result.ids;
			countries = result.countries;
			totalJobs = total;
			jobs = firstPage;
		} catch (error) {
			if (id !== searchId) return;
			console.error('[job-browser] Search failed', error);
			loadError = getUserMessage(error);
		} finally {
			if (id === searchId) loading = false;
		}
	}

	async function loadMore() {
		loadingMore = true;
		try {
			const next = await jobRepository.getMany(ids.slice(jobs.length, jobs.length + pageSize));
			jobs = [...jobs, ...next];
		} catch (error) {
			console.error('[job-browser] Loading more failed', error);
			loadError = getUserMessage(error);
		} finally {
			loadingMore = false;
		}
	}

	function applyQuery(next: JobQuery) {
		const params = serializeJobQuery(next).toString();
		goto(resolve(params ? `${path}?${params}` : path), { reset: false });
	}

	function replaceJob(updated: Job) {
		jobs = jobs.map((job) => (job.id === updated.id ? updated : job));
	}

	$effect(() => {
		// Re-runs when the URL query changes and after every finished collection.
		void collection.lastRun?.completedAt;
		void matching.completedAt;
		const current = query;
		untrack(() => search(current));
	});
</script>

<div class="flex flex-col gap-6">
	<JobFilters
		{query}
		{sources}
		{countries}
		hideStatuses={Boolean(fixedStatuses)}
		targetRoles={fixedStatuses ? undefined : targetRoles}
		onchange={applyQuery}
	/>

	{#if loadError}
		<Card><ErrorState message={loadError} onretry={() => search(query)} /></Card>
	{:else if loading && jobs.length === 0}
		<LoadingState label="Searching jobs…" />
	{:else if totalJobs === 0}
		<Card>{@render empty()}</Card>
	{:else if ids.length === 0}
		<Card>
			<EmptyState
				icon={SearchX}
				title="No jobs match your search"
				description="Try fewer words or remove some filters."
			>
				{#snippet action()}
					{#if effective(query).matchRoles}
						<Button variant="outline" onclick={() => applyQuery({ ...query, matchRoles: false })}>
							Show all jobs
						</Button>
					{/if}
					{#if isFiltered(query)}
						<Button variant="outline" onclick={() => applyQuery({ ...DEFAULT_JOB_QUERY })}>
							Clear search and filters
						</Button>
					{/if}
				{/snippet}
			</EmptyState>
		</Card>
	{:else}
		<div aria-busy={loading} class={['flex flex-col', loading && 'opacity-60']}>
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
							{#snippet actions()}<SaveJobButton {job} onchange={replaceJob} />{/snippet}
						</JobCard>
					</li>
				{/each}
			</ul>
			<LoadMore
				shown={jobs.length}
				total={ids.length}
				noun="jobs"
				loading={loadingMore}
				onloadmore={loadMore}
			/>
		</div>
	{/if}
</div>
