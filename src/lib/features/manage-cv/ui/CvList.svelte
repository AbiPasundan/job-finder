<script lang="ts">
	import FileText from '@lucide/svelte/icons/file-text';
	import type { Resume } from '#entities/resume';
	import { getUserMessage } from '#shared/lib/errors';
	import { Badge, Button, Dialog, toast } from '#shared/ui';
	import { activateCv, deleteCv, formatFileSize } from '../model/manage-cv';

	interface Props {
		resumes: Resume[];
		/** Called after a CV was activated or deleted so the owner can reload. */
		onchange: () => void;
	}

	let { resumes, onchange }: Props = $props();

	let busyId = $state<string>();
	let previewing = $state<{ resume: Resume; url?: string }>();
	let previewOpen = $state(false);
	let textResume = $state<Resume>();
	let textOpen = $state(false);
	let deleting = $state<Resume>();
	let deleteOpen = $state(false);

	const STATUS = {
		PENDING: { label: 'Pending', variant: 'neutral' },
		PROCESSING: { label: 'Processing', variant: 'info' },
		COMPLETED: { label: 'Analyzed', variant: 'success' },
		FAILED: { label: 'No text found', variant: 'warning' }
	} as const;

	async function run(id: string, action: () => Promise<void>, success: string) {
		busyId = id;
		try {
			await action();
			toast.success(success);
			onchange();
		} catch (error) {
			console.error('[manage-cv] Action failed', error);
			toast.error(getUserMessage(error));
		} finally {
			busyId = undefined;
		}
	}

	function openPreview(resume: Resume) {
		// Only PDFs can be shown by the browser; DOCX files fall back to the extracted text.
		previewing = {
			resume,
			url: resume.fileType === 'PDF' ? URL.createObjectURL(resume.fileBlob) : undefined
		};
		previewOpen = true;
	}

	function closePreview() {
		if (previewing?.url) URL.revokeObjectURL(previewing.url);
		previewing = undefined;
	}

	function download(resume: Resume) {
		const url = URL.createObjectURL(resume.fileBlob);
		const link = document.createElement('a');
		link.href = url;
		link.download = resume.fileName;
		link.click();
		setTimeout(() => URL.revokeObjectURL(url), 0);
	}

	const formatDate = (value: string) =>
		new Date(value).toLocaleDateString(undefined, { dateStyle: 'medium' });
</script>

<ul class="divide-y divide-border" aria-label="CV versions">
	{#each resumes as resume (resume.id)}
		<li class="flex flex-col gap-3 py-4 first:pt-0 last:pb-0">
			<div class="flex gap-3">
				<span
					class="inline-flex size-10 shrink-0 items-center justify-center rounded-control bg-primary-soft text-primary-strong"
				>
					<FileText size={18} aria-hidden="true" />
				</span>
				<div class="min-w-0 flex-1">
					<div class="flex flex-wrap items-center gap-2">
						<span class="truncate text-sm font-medium text-foreground">{resume.name}</span>
						<Badge>v{resume.version}</Badge>
						{#if resume.isActive}<Badge variant="primary" dot>Active</Badge>{/if}
						<Badge variant={STATUS[resume.analysisStatus].variant}>
							{STATUS[resume.analysisStatus].label}
						</Badge>
					</div>
					<p class="mt-1 text-xs text-muted">
						{resume.fileType} · {formatFileSize(resume.fileSize)} · Uploaded {formatDate(
							resume.createdAt
						)}
					</p>
					{#if resume.analysisError}
						<p class="mt-1 text-xs text-warning">{resume.analysisError}</p>
					{/if}
				</div>
			</div>
			<div class="flex flex-wrap gap-2 pl-13">
				{#if !resume.isActive}
					<Button
						size="sm"
						variant="secondary"
						loading={busyId === resume.id}
						onclick={() => run(resume.id, () => activateCv(resume.id), 'Active CV changed.')}
					>
						Set active
					</Button>
				{/if}
				<Button size="sm" variant="outline" onclick={() => openPreview(resume)}>Preview</Button>
				{#if resume.extractedText}
					<Button
						size="sm"
						variant="outline"
						onclick={() => {
							textResume = resume;
							textOpen = true;
						}}
					>
						Text
					</Button>
				{/if}
				<Button size="sm" variant="ghost" onclick={() => download(resume)}>Download</Button>
				<Button
					size="sm"
					variant="ghost"
					aria-label="Delete {resume.name} version {resume.version}"
					onclick={() => {
						deleting = resume;
						deleteOpen = true;
					}}
				>
					Delete
				</Button>
			</div>
		</li>
	{/each}
</ul>

<Dialog
	bind:open={previewOpen}
	title={previewing?.resume.name ?? 'Preview'}
	size="lg"
	onclose={closePreview}
>
	{#if previewing?.url}
		<iframe
			src={previewing.url}
			title="Preview of {previewing.resume.fileName}"
			class="h-[70vh] w-full rounded-control border border-border"
		></iframe>
	{:else if previewing}
		<p class="text-sm text-muted">
			DOCX files cannot be displayed in the browser. Download the file or view its extracted text
			instead.
		</p>
	{/if}
</Dialog>

<Dialog bind:open={textOpen} title="Extracted text" description={textResume?.fileName} size="lg">
	<pre
		class="max-h-[60vh] overflow-auto rounded-control bg-subtle p-4 text-xs whitespace-pre-wrap text-foreground">{textResume?.extractedText}</pre>
</Dialog>

<Dialog
	bind:open={deleteOpen}
	title="Delete this CV?"
	description="The file is removed from this browser. Your profile is kept."
	size="sm"
>
	<p class="text-sm text-secondary">
		{deleting?.name} (version {deleting?.version}) will be permanently deleted.
	</p>
	{#snippet footer()}
		<Button variant="outline" onclick={() => (deleteOpen = false)}>Cancel</Button>
		<Button
			variant="destructive"
			loading={busyId === deleting?.id}
			onclick={async () => {
				const target = deleting;
				if (!target) return;
				await run(target.id, () => deleteCv(target.id), 'CV deleted.');
				deleteOpen = false;
			}}
		>
			Delete
		</Button>
	{/snippet}
</Dialog>
