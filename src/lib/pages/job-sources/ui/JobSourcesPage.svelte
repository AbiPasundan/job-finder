<script lang="ts">
	import { onMount } from 'svelte';
	import { SOURCE_CATALOG, type JobSource } from '#entities/job-source';
	import { collection, CollectionPanel } from '#features/collect-jobs';
	import { loadSources, SourceCard } from '#features/manage-job-sources';
	import { getUserMessage } from '#shared/lib/errors';
	import { Card, ErrorState, LoadingState, PageHeader, SectionHeader } from '#shared/ui';

	let loading = $state(true);
	let loadError = $state<string>();
	let sources = $state<JobSource[]>([]);

	const supported = $derived(sources.filter((s) => SOURCE_CATALOG[s.slug].isSupported));
	const restricted = $derived(sources.filter((s) => !SOURCE_CATALOG[s.slug].isSupported));

	async function load() {
		loading = true;
		loadError = undefined;
		try {
			sources = await loadSources();
		} catch (error) {
			console.error('[job-sources] Failed to load', error);
			loadError = getUserMessage(error);
		} finally {
			loading = false;
		}
	}

	function replace(updated: JobSource) {
		sources = sources.map((source) => (source.id === updated.id ? updated : source));
	}

	onMount(load);

	// A finished run changes source status, last collection time and errors.
	$effect(() => {
		if (collection.lastRun?.completedAt) {
			loadSources()
				.then((fresh) => (sources = fresh))
				.catch((error: unknown) => console.error('[job-sources] Failed to reload', error));
		}
	});
</script>

<svelte:head>
	<title>Sources · Job Finder</title>
</svelte:head>

<PageHeader title="Sources" subtitle="Manage where Job Finder collects jobs from." />

{#if loading}
	<LoadingState label="Loading sources…" />
{:else if loadError}
	<Card><ErrorState message={loadError} onretry={load} /></Card>
{:else}
	<div class="flex flex-col gap-8">
		<CollectionPanel {sources} />
		<section class="flex flex-col gap-4">
			<SectionHeader
				title="Automatic collection"
				subtitle="Public feeds that Job Finder can read on your behalf."
			/>
			{#each supported as source (source.id)}
				<SourceCard {source} onchange={replace} />
			{/each}
		</section>
		<section class="flex flex-col gap-4">
			<SectionHeader
				title="Not supported"
				subtitle="Platforms whose terms do not permit automated collection."
			/>
			{#each restricted as source (source.id)}
				<SourceCard {source} onchange={replace} />
			{/each}
		</section>
	</div>
{/if}
