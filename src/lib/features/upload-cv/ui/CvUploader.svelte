<script lang="ts">
	import Upload from '@lucide/svelte/icons/upload';
	import { getUserMessage } from '#shared/lib/errors';
	import { CV_FILE_ACCEPT } from '#shared/lib/file';
	import { Spinner } from '#shared/ui';
	import { uploadCv, type UploadResult } from '../model/upload-cv';

	interface Props {
		onuploaded: (result: UploadResult) => void;
		class?: string;
	}

	let { onuploaded, class: className = '' }: Props = $props();

	const uid = $props.id();
	let uploading = $state(false);
	let dragging = $state(false);
	let error = $state<string>();
	let input = $state<HTMLInputElement>();

	async function handle(file: File | undefined) {
		if (!file || uploading) return;
		uploading = true;
		error = undefined;
		try {
			onuploaded(await uploadCv(file));
		} catch (cause) {
			console.error('[upload-cv] Upload failed', cause);
			error = getUserMessage(cause);
		} finally {
			uploading = false;
			if (input) input.value = '';
		}
	}

	function ondrop(event: DragEvent) {
		event.preventDefault();
		dragging = false;
		void handle(event.dataTransfer?.files[0]);
	}
</script>

<div class={className}>
	<label
		for={uid}
		class={[
			'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-card border-2 border-dashed px-6 py-8 text-center transition-colors focus-within:border-primary focus-within:ring-1 focus-within:ring-primary',
			dragging ? 'border-primary bg-primary-soft' : 'border-border bg-surface hover:bg-subtle',
			uploading && 'pointer-events-none opacity-70'
		]}
		ondragover={(event) => {
			event.preventDefault();
			dragging = true;
		}}
		ondragleave={() => (dragging = false)}
		{ondrop}
	>
		<span
			class="inline-flex size-10 items-center justify-center rounded-full bg-primary-soft text-primary-strong"
		>
			{#if uploading}
				<Spinner />
			{:else}
				<Upload size={20} aria-hidden="true" />
			{/if}
		</span>
		<span class="text-sm font-medium text-foreground">
			{uploading ? 'Reading your CV…' : 'Upload a CV'}
		</span>
		<span class="text-xs text-muted"
			>Drop a file here or click to browse. PDF or DOCX, up to 10 MB.</span
		>
		<input
			bind:this={input}
			id={uid}
			type="file"
			accept={CV_FILE_ACCEPT}
			class="sr-only"
			disabled={uploading}
			aria-describedby={error ? `${uid}-error` : undefined}
			onchange={(event) => handle(event.currentTarget.files?.[0])}
		/>
	</label>
	{#if error}
		<p id="{uid}-error" role="alert" class="mt-2 text-sm text-destructive">{error}</p>
	{/if}
</div>
