<script lang="ts">
	import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
	import { onMount } from 'svelte';
	import { getUserMessage } from '#shared/lib/errors';
	import { Button, Checkbox, Dialog, toast } from '#shared/ui';
	import {
		formatBytes,
		getStorageInfo,
		resetAllData,
		type StorageInfo
	} from '../model/manage-data';
	import BackupPanel from './BackupPanel.svelte';

	interface Props {
		/** Called after a backup import wrote data. */
		onimported?: () => void;
	}

	let { onimported }: Props = $props();

	let info = $state<StorageInfo>();
	let infoError = $state<string>();
	let confirmOpen = $state(false);
	let understood = $state(false);
	let resetting = $state(false);
	let backup = $state<BackupPanel>();

	const DELETED = [
		'All collected jobs and their source records',
		'Your CV files and candidate profile',
		'Your job preferences',
		'Saved jobs, application tracking, notes and history',
		'Match results and collection history',
		'Source and collection settings, and display settings'
	];

	async function reset() {
		resetting = true;
		try {
			await resetAllData();
			// A fresh start: the reload reopens an empty database with default settings.
			location.reload();
		} catch (error) {
			console.error('[manage-data] Reset failed', error);
			toast.error(getUserMessage(error));
			resetting = false;
		}
	}

	function refreshInfo() {
		getStorageInfo()
			.then((loaded) => (info = loaded))
			.catch((error: unknown) => (infoError = getUserMessage(error)));
	}

	onMount(refreshInfo);
</script>

<div class="flex flex-col gap-6 text-sm">
	<section aria-labelledby="storage-title">
		<h3 id="storage-title" class="mb-2 font-medium text-foreground">Storage</h3>
		{#if infoError}
			<p class="text-destructive">{infoError}</p>
		{:else if !info}
			<p class="text-muted">Loading…</p>
		{:else}
			<dl class="grid gap-x-6 gap-y-2 sm:grid-cols-3 lg:grid-cols-5">
				<div>
					<dt class="text-muted">Jobs</dt>
					<dd class="font-medium">{info.counts.jobs}</dd>
				</div>
				<div>
					<dt class="text-muted">Applications</dt>
					<dd class="font-medium">{info.counts.applications}</dd>
				</div>
				<div>
					<dt class="text-muted">CV files</dt>
					<dd class="font-medium">{info.counts.resumes}</dd>
				</div>
				<div>
					<dt class="text-muted">Match results</dt>
					<dd class="font-medium">{info.counts.matchResults}</dd>
				</div>
				<div>
					<dt class="text-muted">Collection runs</dt>
					<dd class="font-medium">{info.counts.collectionRuns}</dd>
				</div>
			</dl>
			<p class="mt-3 text-muted">
				{#if info.usage !== undefined && info.quota !== undefined}
					Using {formatBytes(info.usage)} of {formatBytes(info.quota)} available to this site.
				{:else}
					This browser does not report how much storage is used.
				{/if}
				Data is stored only in this browser on this device and is not synchronised.
			</p>
		{/if}
	</section>

	<section aria-label="Backup and restore">
		<BackupPanel
			bind:this={backup}
			onimported={() => {
				refreshInfo();
				onimported?.();
			}}
		/>
	</section>

	<section aria-labelledby="reset-title" class="rounded-control border border-danger-line p-4">
		<h3 id="reset-title" class="mb-1 font-medium text-foreground">Reset application data</h3>
		<p class="mb-3 text-secondary">Delete everything Job Finder has stored in this browser.</p>
		<Button
			variant="destructive"
			size="sm"
			onclick={() => ((understood = false), (confirmOpen = true))}
		>
			Reset all data…
		</Button>
	</section>
</div>

<Dialog
	bind:open={confirmOpen}
	title="Reset all application data?"
	description="This permanently deletes the following from this browser:"
	size="sm"
>
	<div class="flex flex-col gap-4 text-sm">
		<ul class="list-disc pl-5 text-foreground">
			{#each DELETED as item (item)}<li>{item}</li>{/each}
		</ul>
		<p class="flex gap-2 text-danger">
			<TriangleAlert size={16} class="mt-0.5 shrink-0" aria-hidden="true" />
			This cannot be undone. Without a backup, the data cannot be recovered.
		</p>
		<div>
			<Button variant="outline" size="sm" onclick={() => backup?.exportBackup('zip')}>
				Download a backup first
			</Button>
		</div>
		<Checkbox label="I understand that all my data will be deleted" bind:checked={understood} />
	</div>
	{#snippet footer()}
		<Button variant="ghost" onclick={() => (confirmOpen = false)}>Cancel</Button>
		<Button variant="destructive" disabled={!understood} loading={resetting} onclick={reset}>
			Delete all data
		</Button>
	{/snippet}
</Dialog>
