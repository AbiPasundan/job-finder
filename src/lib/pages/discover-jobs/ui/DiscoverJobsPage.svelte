<script lang="ts">
	import Search from '@lucide/svelte/icons/search';
	import SearchX from '@lucide/svelte/icons/search-x';
	import { untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { candidateProfileRepository } from '#entities/candidate-profile';
	import { jobRepository, type Job } from '#entities/job';
	import { jobSourceRepository, SOURCE_CATALOG } from '#entities/job-source';
	import { matchResultRepository, type MatchResult } from '#entities/match-result';
	import { matching } from '#features/calculate-job-match';
	import { collection } from '#features/collect-jobs';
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
	import {
		Button,
		Card,
		EmptyState,
		ErrorState,
		LoadMore,
		LoadingState,
		PageHeader
	} from '#shared/ui';
	import { JobList } from '#widgets/job-list';

	const pageSize = uiPreferences.read().jobListPageSize;
	const query = $derived(parseJobQuery(page.url.searchParams));

	let loading = $state(true);
	let loadingMore = $state(false);
	let loadError = $state<string>();
	let ids = $state<string[]>([]);
	let jobs = $state<Job[]>([]);
	let totalJobs = $state(0);
	let countries = $state<string[]>([]);
	let sources = $state<{ id: string; name: string }[]>([]);
	let matches = $state<Map<string, MatchResult>>(new Map());
	const scores = $derived(
		new Map(
			[...matches].flatMap(([jobId, result]) =>
				result.score === null ? [] : [[jobId, result.score] as const]
			)
		)
	);
	const sourceNames = $derived(new Map(sources.map((source) => [source.id, source.name])));

	async function loadContext() {
		const [allSources, profile] = await Promise.all([
			jobSourceRepository.getAll(),
			candidateProfileRepository.getActive()
		]);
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
				searchJobs(current, scores),
				jobRepository.count()
			]);
			const firstPage = await jobRepository.getMany(result.ids.slice(0, pageSize));
			if (id !== searchId) return;
			ids = result.ids;
			countries = result.countries;
			totalJobs = total;
			jobs = firstPage;
		} catch (error) {
			if (id !== searchId) return;
			console.error('[discover-jobs] Search failed', error);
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
			console.error('[discover-jobs] Loading more failed', error);
			loadError = getUserMessage(error);
		} finally {
			loadingMore = false;
		}
	}

	function applyQuery(next: JobQuery) {
		const params = serializeJobQuery(next).toString();
		goto(resolve(params ? `/discover?${params}` : '/discover'), { reset: false });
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

<svelte:head>
	<title>Discover Jobs · Job Finder</title>
</svelte:head>

<PageHeader
	title="Discover Jobs"
	subtitle="Search and filter the jobs collected from your sources."
/>

<div class="flex flex-col gap-6">
	<JobFilters {query} {sources} {countries} onchange={applyQuery} />

	{#if loadError}
		<Card><ErrorState message={loadError} onretry={() => search(query)} /></Card>
	{:else if loading && jobs.length === 0}
		<LoadingState label="Searching jobs…" />
	{:else if totalJobs === 0}
		<Card>
			<EmptyState
				icon={Search}
				title="No jobs collected yet"
				description="Jobs appear here after the first collection from your enabled sources."
			>
				{#snippet action()}
					<Button href={resolve('/sources')} variant="outline">Go to sources</Button>
				{/snippet}
			</EmptyState>
		</Card>
	{:else if ids.length === 0}
		<Card>
			<EmptyState
				icon={SearchX}
				title="No jobs match your search"
				description="Try fewer words or remove some filters."
			>
				{#snippet action()}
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
			<JobList {jobs} {sourceNames} {matches} onchange={replaceJob} />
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
