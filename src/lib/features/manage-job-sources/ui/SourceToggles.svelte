<script lang="ts">
	import { onMount } from 'svelte';
	import { SOURCE_CATALOG, type JobSource } from '#entities/job-source';
	import { getUserMessage } from '#shared/lib/errors';
	import { Switch, toast } from '#shared/ui';
	import { loadSources, setSourceEnabled } from '../model/manage-sources';

	let sources = $state<JobSource[]>([]);
	let loadError = $state<string>();
	// Re-rendering the switches puts a failed toggle back to its stored state.
	let failures = $state(0);

	async function toggle(source: JobSource, isEnabled: boolean) {
		try {
			const updated = await setSourceEnabled(source, isEnabled);
			sources = sources.map((item) => (item.id === updated.id ? updated : item));
			toast.success(`${source.name} ${isEnabled ? 'enabled' : 'disabled'}.`);
		} catch (error) {
			console.error('[manage-job-sources] Toggle failed', error);
			toast.error(getUserMessage(error));
			failures += 1;
		}
	}

	onMount(() => {
		loadSources()
			.then((loaded) => (sources = loaded.filter((s) => SOURCE_CATALOG[s.slug].isSupported)))
			.catch((error: unknown) => (loadError = getUserMessage(error)));
	});
</script>

{#if loadError}
	<p class="text-sm text-destructive">{loadError}</p>
{:else}
	{#key failures}
		<ul aria-label="Automatic sources" class="flex flex-col gap-3">
			{#each sources as source (source.id)}
				<li>
					<Switch
						label="Collect from {source.name}"
						checked={source.isEnabled}
						onchange={(checked) => toggle(source, checked)}
					/>
				</li>
			{/each}
		</ul>
	{/key}
{/if}
