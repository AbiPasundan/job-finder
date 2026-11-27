<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { jobPreferenceRepository, type JobPreference } from '#entities/job-preference';
	import { matching } from '#features/calculate-job-match';
	import { PreferencesForm } from '#features/manage-job-preferences';
	import { getUserMessage } from '#shared/lib/errors';
	import { Card, ErrorState, LoadingState, PageHeader } from '#shared/ui';

	let loading = $state(true);
	let loadError = $state<string>();
	let preference = $state<JobPreference>();

	async function load() {
		loading = true;
		loadError = undefined;
		try {
			preference = await jobPreferenceRepository.getActive();
		} catch (error) {
			console.error('[job-preferences] Failed to load', error);
			loadError = getUserMessage(error);
		} finally {
			loading = false;
		}
	}

	function handleSaved(saved: JobPreference) {
		preference = saved;
		// Preferences feed matching: recalculate now rather than at the next collection.
		void matching.refresh();
	}

	onMount(load);
</script>

<svelte:head>
	<title>Preferences · Job Finder</title>
</svelte:head>

<PageHeader title="Preferences" subtitle="Tell Job Finder what kind of work you are looking for." />

{#if loading}
	<LoadingState label="Loading preferences…" />
{:else if loadError}
	<Card><ErrorState message={loadError} onretry={load} /></Card>
{:else}
	<p class="mb-6 text-sm text-secondary">
		Your skills and experience come from <a
			href={resolve('/cv')}
			class="text-primary-strong underline underline-offset-2 hover:no-underline">My CV</a
		>. Which platforms are searched is set in
		<a
			href={resolve('/sources')}
			class="text-primary-strong underline underline-offset-2 hover:no-underline">Sources</a
		>.
		{#if !preference}No preferences saved yet: matching uses your CV profile only.{/if}
	</p>
	{#key preference?.id}
		<PreferencesForm {preference} onsaved={handleSaved} />
	{/key}
{/if}
