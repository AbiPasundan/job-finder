<script lang="ts">
	import History from '@lucide/svelte/icons/history';
	import { untrack } from 'svelte';
	import { resolve } from '$app/paths';
	import {
		collectionErrorRepository,
		collectionRunRepository,
		type CollectionError,
		type CollectionRun
	} from '#entities/collection-run';
	import { jobSourceRepository } from '#entities/job-source';
	import { collection } from '#features/collect-jobs';
	import { getUserMessage } from '#shared/lib/errors';
	import {
		Badge,
		Button,
		Card,
		EmptyState,
		ErrorState,
		LoadMore,
		LoadingState,
		PageHeader
	} from '#shared/ui';
	import { formatDuration } from '../model/format-duration';

	const PAGE_SIZE = 20;

	let loading = $state(true);
	let loadError = $state<string>();
	let runs = $state<CollectionRun[]>([]);
	let total = $state(0);
	let limit = $state(PAGE_SIZE);
	let sourceNames = $state<Map<string, string>>(new Map());
	/** Errors per run, loaded when a run is opened. */
	let errors = $state<Record<string, CollectionError[] | 'loading' | 'failed'>>({});

	const STATUS = {
		RUNNING: { label: 'Running', variant: 'info' },
		COMPLETED: { label: 'Completed', variant: 'success' },
		PARTIAL: { label: 'Partially completed', variant: 'warning' },
		FAILED: { label: 'Failed', variant: 'destructive' },
		CANCELLED: { label: 'Cancelled', variant: 'neutral' }
	} as const;

	const formatDateTime = (value: string) =>
		new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'medium' });

	async function load() {
		loadError = undefined;
		try {
			const [recent, count, sources] = await Promise.all([
				collectionRunRepository.listRecent(limit),
				collectionRunRepository.count(),
				jobSourceRepository.getAll()
			]);
			runs = recent;
			total = count;
			sourceNames = new Map(sources.map((source) => [source.id, source.name]));
		} catch (error) {
			console.error('[collection-history] Failed to load', error);
			loadError = getUserMessage(error);
		} finally {
			loading = false;
		}
	}

	async function loadErrors(run: CollectionRun) {
		if (errors[run.id] && errors[run.id] !== 'failed') return;
		errors[run.id] = 'loading';
		try {
			errors[run.id] = await collectionErrorRepository.listByRun(run.id);
		} catch (error) {
			console.error('[collection-history] Failed to load errors', error);
			errors[run.id] = 'failed';
		}
	}

	function loadMore() {
		limit += PAGE_SIZE;
		void load();
	}

	// Reloads after every collection run so a new run appears without a page reload.
	$effect(() => {
		void collection.lastRun?.completedAt;
		untrack(load);
	});
</script>

<svelte:head>
	<title>Collection History · Job Finder</title>
</svelte:head>

<PageHeader title="Collection History" subtitle="Results of every job collection run." />

{#if loading}
	<LoadingState label="Loading collection history…" />
{:else if loadError}
	<Card><ErrorState message={loadError} onretry={load} /></Card>
{:else if runs.length === 0}
	<Card>
		<EmptyState
			icon={History}
			title="No collection runs yet"
			description="Each collection run and its results will be recorded here."
		>
			{#snippet action()}
				<Button href={resolve('/sources')} variant="outline">Collect jobs</Button>
			{/snippet}
		</EmptyState>
	</Card>
{:else}
	<ul aria-label="Collection runs" class="flex flex-col gap-3">
		{#each runs as run (run.id)}
			{@const runErrors = errors[run.id]}
			<li>
				<details
					class="group rounded-card border border-border bg-surface"
					ontoggle={(event) => event.currentTarget.open && loadErrors(run)}
				>
					<summary class="flex cursor-pointer flex-wrap items-center justify-between gap-3 p-4">
						<div class="flex flex-col gap-1">
							<div class="flex items-center gap-2">
								<Badge variant={STATUS[run.status].variant} dot>{STATUS[run.status].label}</Badge>
								<span class="text-sm font-medium text-foreground">
									{formatDateTime(run.startedAt)}
								</span>
							</div>
							<span class="text-xs text-muted">
								{run.completedAt
									? `Took ${formatDuration(run.startedAt, run.completedAt)}`
									: 'Not finished'}
							</span>
						</div>
						<dl class="flex flex-wrap gap-x-5 gap-y-1 text-sm">
							<div class="flex gap-1.5">
								<dt class="text-muted">Found</dt>
								<dd class="font-medium">{run.statistics.jobsFound}</dd>
							</div>
							<div class="flex gap-1.5">
								<dt class="text-muted">New</dt>
								<dd class="font-medium">{run.statistics.jobsCreated}</dd>
							</div>
							<div class="flex gap-1.5">
								<dt class="text-muted">Updated</dt>
								<dd class="font-medium">{run.statistics.jobsUpdated}</dd>
							</div>
							<div class="flex gap-1.5">
								<dt class="text-muted">Failed sources</dt>
								<dd class={['font-medium', run.statistics.failedSources > 0 && 'text-destructive']}>
									{run.statistics.failedSources} of {run.statistics.totalSources}
								</dd>
							</div>
						</dl>
					</summary>

					<div class="flex flex-col gap-4 border-t border-border p-4 text-sm">
						<dl class="grid gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-4">
							<div>
								<dt class="text-muted">Started</dt>
								<dd>{formatDateTime(run.startedAt)}</dd>
							</div>
							<div>
								<dt class="text-muted">Finished</dt>
								<dd>{run.completedAt ? formatDateTime(run.completedAt) : '—'}</dd>
							</div>
							<div>
								<dt class="text-muted">Sources</dt>
								<dd>
									{run.sourceIds.map((id) => sourceNames.get(id) ?? 'Unknown source').join(', ') ||
										'—'}
								</dd>
							</div>
							<div>
								<dt class="text-muted">Already known</dt>
								<dd>{run.statistics.duplicatesSkipped}</dd>
							</div>
						</dl>

						<section aria-label="Errors">
							<h3 class="mb-2 font-medium text-foreground">Errors</h3>
							{#if runErrors === 'loading' || runErrors === undefined}
								<p class="text-muted">Loading…</p>
							{:else if runErrors === 'failed'}
								<p class="text-destructive">The errors of this run could not be loaded.</p>
							{:else if runErrors.length === 0}
								<p class="text-muted">No errors.</p>
							{:else}
								<ul class="flex flex-col gap-2">
									{#each runErrors as error (error.id)}
										<li class="rounded-control border border-danger-line bg-danger-soft p-3">
											<p class="font-medium text-foreground">
												{sourceNames.get(error.sourceId) ?? 'Unknown source'}
												{#if error.errorCode}<span class="ml-1 text-xs font-normal text-muted"
														>{error.errorCode}</span
													>{/if}
											</p>
											<p class="text-secondary">{error.message}</p>
											<p class="text-xs text-muted">
												{formatDateTime(error.occurredAt)} ·
												{error.recoverable
													? 'Temporary: a later run may succeed'
													: 'Needs attention'}
											</p>
										</li>
									{/each}
								</ul>
							{/if}
						</section>
					</div>
				</details>
			</li>
		{/each}
	</ul>
	<LoadMore shown={runs.length} {total} noun="runs" onloadmore={loadMore} />
{/if}
