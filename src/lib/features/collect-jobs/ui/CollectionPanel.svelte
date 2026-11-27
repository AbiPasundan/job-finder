<script lang="ts">
	import RefreshCw from '@lucide/svelte/icons/refresh-cw';
	import { onMount } from 'svelte';
	import { collectionRunRepository } from '#entities/collection-run';
	import type { JobSource } from '#entities/job-source';
	import { getUserMessage } from '#shared/lib/errors';
	import { Badge, Button, Card, Select, SectionHeader, Switch, toast } from '#shared/ui';
	import { collection } from '../model/collection.svelte';
	import { COLLECTION_INTERVALS, collectionSettings } from '../model/collection-settings';

	interface Props {
		/** Current source configurations, used to offer a retry for failed sources. */
		sources: JobSource[];
	}

	let { sources }: Props = $props();

	let settings = $state(collectionSettings.read());
	const failedSources = $derived(
		sources.filter((source) => source.isEnabled && source.status === 'ERROR')
	);

	const RUN_STATUS = {
		RUNNING: { label: 'Running', variant: 'info' },
		COMPLETED: { label: 'Completed', variant: 'success' },
		PARTIAL: { label: 'Partially completed', variant: 'warning' },
		FAILED: { label: 'Failed', variant: 'destructive' },
		CANCELLED: { label: 'Cancelled', variant: 'neutral' }
	} as const;

	const PROGRESS = {
		COLLECTING: 'Collecting…',
		COMPLETED: 'Completed',
		PARTIAL: 'Completed with skipped listings',
		FAILED: 'Failed',
		CANCELLED: 'Cancelled'
	} as const;

	const INTERVAL_OPTIONS = COLLECTION_INTERVALS.map((minutes) => ({
		value: String(minutes),
		label: minutes < 60 ? `Every ${minutes} minutes` : `Every ${minutes / 60} hour(s)`
	}));

	const formatDate = (value: string) =>
		new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

	async function start(sourceIds?: string[]) {
		const run = await collection.start(sourceIds);
		if (collection.error) toast.error(collection.error);
		else if (run?.status === 'COMPLETED') toast.success('Job collection completed.');
		else if (run?.status === 'PARTIAL') toast.info('Job collection completed with problems.');
		else if (run?.status === 'FAILED') toast.error('Job collection failed.');
	}

	function saveSettings(changes: Partial<typeof settings>) {
		try {
			collectionSettings.write({ ...settings, ...changes });
			settings = collectionSettings.read();
		} catch (error) {
			toast.error(getUserMessage(error));
		}
	}

	onMount(() => {
		if (collection.lastRun) return;
		collectionRunRepository
			.listRecent(1)
			.then(([run]) => (collection.lastRun ??= run))
			.catch((error: unknown) => console.error('[collect-jobs] Failed to load last run', error));
	});
</script>

<Card>
	<section aria-label="Collection" class="flex flex-col gap-4">
		<div class="flex flex-wrap items-start justify-between gap-3">
			<SectionHeader
				title="Collection"
				subtitle="Collect jobs from the enabled sources. Runs only while Job Finder is open."
			/>
			{#if collection.running}
				<Button variant="outline" onclick={() => collection.cancel()}>Cancel</Button>
			{:else}
				<Button onclick={() => start()}>
					<RefreshCw size={16} aria-hidden="true" />
					Collect now
				</Button>
			{/if}
		</div>

		<div class="flex flex-wrap items-end gap-4">
			<Switch
				label="Collect automatically"
				checked={settings.autoCollect}
				onchange={(autoCollect) => saveSettings({ autoCollect })}
			/>
			<Select
				label="Interval"
				hideLabel
				value={String(settings.intervalMinutes)}
				options={INTERVAL_OPTIONS}
				disabled={!settings.autoCollect}
				onchange={(event) => saveSettings({ intervalMinutes: Number(event.currentTarget.value) })}
				class="w-48"
			/>
		</div>

		{#if collection.progress.length > 0}
			<ul aria-label="Collection progress" aria-live="polite" class="flex flex-col gap-1 text-sm">
				{#each collection.progress as item (item.id)}
					<li class="flex justify-between gap-3">
						<span class="text-foreground">{item.name}</span>
						<span class={item.state === 'FAILED' ? 'text-destructive' : 'text-muted'}>
							{PROGRESS[item.state]}
						</span>
					</li>
				{/each}
			</ul>
		{/if}

		{#if collection.lastRun && !collection.running}
			{@const run = collection.lastRun}
			<div class="flex flex-col gap-2 border-t border-border pt-4 text-sm" data-testid="last-run">
				<div class="flex flex-wrap items-center gap-2">
					<span class="font-medium text-foreground">Last run</span>
					<Badge variant={RUN_STATUS[run.status].variant}>{RUN_STATUS[run.status].label}</Badge>
					<span class="text-muted">{formatDate(run.startedAt)}</span>
				</div>
				<dl class="flex flex-wrap gap-x-6 gap-y-1">
					<div class="flex gap-1.5">
						<dt class="text-muted">Found</dt>
						<dd class="font-medium text-foreground">{run.statistics.jobsFound}</dd>
					</div>
					<div class="flex gap-1.5">
						<dt class="text-muted">New</dt>
						<dd class="font-medium text-foreground">{run.statistics.jobsCreated}</dd>
					</div>
					<div class="flex gap-1.5">
						<dt class="text-muted">Updated</dt>
						<dd class="font-medium text-foreground">{run.statistics.jobsUpdated}</dd>
					</div>
					<div class="flex gap-1.5">
						<dt class="text-muted">Already known</dt>
						<dd class="font-medium text-foreground">{run.statistics.duplicatesSkipped}</dd>
					</div>
				</dl>
				{#if run.errors.length > 0}
					<ul class="flex flex-col gap-0.5 text-destructive">
						{#each run.errors as message, index (index)}<li>{message}</li>{/each}
					</ul>
				{/if}
			</div>
		{/if}

		{#if failedSources.length > 0 && !collection.running}
			<div class="flex flex-wrap items-center gap-3 text-sm">
				<span class="text-secondary">
					Failed: {failedSources.map((source) => source.name).join(', ')}
				</span>
				<Button
					variant="outline"
					size="sm"
					onclick={() => start(failedSources.map((source) => source.id))}
				>
					Retry failed
				</Button>
			</div>
		{/if}
	</section>
</Card>
