<script lang="ts">
	import Download from '@lucide/svelte/icons/download';
	import Upload from '@lucide/svelte/icons/upload';
	import { getUserMessage } from '#shared/lib/errors';
	import { Button, Dialog, toast } from '#shared/ui';
	import { backupFileName, createJsonExport, createZipBackup } from '../model/backup-export';
	import {
		IMPORT_TABLES,
		IMPORT_TABLE_LABELS,
		applyImport,
		countWrites,
		planImport,
		readBackupFile,
		type ImportPlan
	} from '../model/backup-import';

	interface Props {
		/** Called after an import wrote data, so the app can refresh what it shows. */
		onimported?: () => void;
	}

	let { onimported }: Props = $props();

	let exporting = $state<'zip' | 'json'>();
	let reading = $state(false);
	let importing = $state(false);
	// Raw: the plan goes to IndexedDB, which cannot store Svelte's reactive proxies.
	let plan = $state.raw<ImportPlan>();
	let previewOpen = $state(false);
	let fileInput = $state<HTMLInputElement>();

	function download(blob: Blob, name: string) {
		const url = URL.createObjectURL(blob);
		const link = document.createElement('a');
		link.href = url;
		link.download = name;
		link.click();
		setTimeout(() => URL.revokeObjectURL(url), 1000);
	}

	export async function exportBackup(kind: 'zip' | 'json') {
		exporting = kind;
		try {
			const blob = kind === 'zip' ? await createZipBackup() : await createJsonExport();
			download(blob, backupFileName(kind));
			toast.success(kind === 'zip' ? 'Backup downloaded.' : 'Data exported without CV files.');
		} catch (error) {
			console.error('[manage-data] Export failed', error);
			toast.error(getUserMessage(error));
		} finally {
			exporting = undefined;
		}
	}

	async function choose(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		input.value = '';
		if (!file) return;
		reading = true;
		try {
			plan = await planImport(await readBackupFile(file));
			previewOpen = true;
		} catch (error) {
			console.error('[manage-data] Import check failed', error);
			toast.error(getUserMessage(error));
		} finally {
			reading = false;
		}
	}

	async function confirmImport() {
		if (!plan) return;
		importing = true;
		try {
			const written = await applyImport(plan);
			previewOpen = false;
			plan = undefined;
			toast.success(`Import finished: ${written} record(s) added or updated.`);
			onimported?.();
		} catch (error) {
			console.error('[manage-data] Import failed', error);
			toast.error(`Nothing was imported. ${getUserMessage(error)}`);
		} finally {
			importing = false;
		}
	}

	const formatDate = (value: string) =>
		new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
</script>

<div class="flex flex-col gap-4 text-sm">
	<div>
		<h3 class="mb-1 font-medium text-foreground">Back up</h3>
		<p class="mb-3 text-secondary">
			The full backup is a ZIP file with all your data and your original CV files. The data export
			is a JSON file without CV files.
		</p>
		<div class="flex flex-wrap gap-2">
			<Button size="sm" loading={exporting === 'zip'} onclick={() => exportBackup('zip')}>
				<Download size={16} aria-hidden="true" />
				Download full backup (.zip)
			</Button>
			<Button
				variant="outline"
				size="sm"
				loading={exporting === 'json'}
				onclick={() => exportBackup('json')}
			>
				Export data only (.json)
			</Button>
		</div>
	</div>

	<div>
		<h3 class="mb-1 font-medium text-foreground">Restore</h3>
		<p class="mb-3 text-secondary">
			Import a Job Finder backup. You will see what changes before anything is saved. Existing data
			is never deleted, and records that are newer on this device are kept.
		</p>
		<input
			bind:this={fileInput}
			type="file"
			accept=".zip,.json,application/zip,application/json"
			class="sr-only"
			aria-label="Backup file to import"
			onchange={choose}
		/>
		<Button variant="outline" size="sm" loading={reading} onclick={() => fileInput?.click()}>
			<Upload size={16} aria-hidden="true" />
			Import backup…
		</Button>
	</div>
</div>

<Dialog
	bind:open={previewOpen}
	title="Review import"
	description={plan
		? `Backup from ${formatDate(plan.metadata.exportedAt)}, Job Finder ${plan.metadata.appVersion}`
		: undefined}
	size="lg"
	onclose={() => (plan = undefined)}
>
	{#if plan}
		<div class="flex flex-col gap-4 text-sm">
			{#if !plan.metadata.includesCvFiles}
				<p
					role="note"
					class="rounded-control border border-warning-line bg-warning-soft p-3 text-warning"
				>
					This is a data export without CV files: your CV documents cannot be restored from it.
				</p>
			{/if}
			<div class="relative overflow-x-auto">
				<table class="w-full text-left" aria-label="Import summary">
					<thead class="border-b border-border text-xs text-muted uppercase">
						<tr>
							<th scope="col" class="py-2 pr-3 font-semibold">Data</th>
							<th scope="col" class="py-2 pr-3 text-right font-semibold">New</th>
							<th scope="col" class="py-2 pr-3 text-right font-semibold">Updated</th>
							<th scope="col" class="py-2 pr-3 text-right font-semibold">Unchanged</th>
							<th scope="col" class="py-2 pr-3 text-right font-semibold">Kept yours</th>
							<th scope="col" class="py-2 text-right font-semibold">Skipped</th>
						</tr>
					</thead>
					<tbody class="tabular-nums">
						{#each IMPORT_TABLES as table (table)}
							{@const row = plan.summary[table]}
							<tr class="border-b border-border last:border-0">
								<th scope="row" class="py-1.5 pr-3 font-normal text-foreground">
									{IMPORT_TABLE_LABELS[table]}
								</th>
								<td class="py-1.5 pr-3 text-right">{row.add}</td>
								<td class="py-1.5 pr-3 text-right">{row.update}</td>
								<td class="py-1.5 pr-3 text-right text-muted">{row.unchanged}</td>
								<td class="py-1.5 pr-3 text-right text-muted">{row.keptLocal}</td>
								<td class={['py-1.5 text-right', row.rejected > 0 && 'text-destructive']}>
									{row.rejected}
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
			<p class="text-xs text-muted">
				"Kept yours" means the record on this device is newer or takes its place (one profile and
				one set of preferences); it is not changed.
			</p>
			{#if plan.problemCount > 0}
				<details>
					<summary class="cursor-pointer text-destructive">
						{plan.problemCount} record(s) will be skipped
					</summary>
					<ul class="mt-2 list-disc pl-5 text-secondary">
						{#each plan.problems as problem, index (index)}<li>{problem}</li>{/each}
					</ul>
				</details>
			{/if}
		</div>
	{/if}
	{#snippet footer()}
		<Button variant="ghost" onclick={() => (previewOpen = false)}>Cancel</Button>
		<Button loading={importing} disabled={!plan || countWrites(plan) === 0} onclick={confirmImport}>
			{plan && countWrites(plan) > 0
				? `Import ${countWrites(plan)} record(s)`
				: 'Nothing to import'}
		</Button>
	{/snippet}
</Dialog>
