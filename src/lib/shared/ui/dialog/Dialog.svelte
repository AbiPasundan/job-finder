<script lang="ts">
	import X from '@lucide/svelte/icons/x';
	import type { Snippet } from 'svelte';

	interface Props {
		open: boolean;
		title: string;
		description?: string;
		/** `panel` docks the dialog to the right edge as a slide-over. */
		variant?: 'modal' | 'panel';
		size?: 'sm' | 'md' | 'lg';
		children: Snippet;
		footer?: Snippet;
		onclose?: () => void;
	}

	const uid = $props.id();

	let {
		open = $bindable(false),
		title,
		description,
		variant = 'modal',
		size = 'md',
		children,
		footer,
		onclose
	}: Props = $props();

	let dialog = $state<HTMLDialogElement>();

	const SIZE_CLASSES = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl' };

	// The native <dialog> owns focus trapping, Escape handling and the top layer; this only
	// mirrors the `open` prop onto it.
	$effect(() => {
		if (!dialog) return;
		if (open && !dialog.open) dialog.showModal();
		else if (!open && dialog.open) dialog.close();
	});

	function handleClose() {
		open = false;
		onclose?.();
	}
</script>

<!-- Backdrop click is a pointer shortcut; Escape and the close button cover keyboards. -->
<dialog
	bind:this={dialog}
	aria-labelledby="{uid}-title"
	aria-describedby={description ? `${uid}-description` : undefined}
	onclose={handleClose}
	onclick={(event) => {
		if (event.target === dialog) dialog?.close();
	}}
	class={[
		'w-full border-border bg-surface p-0 text-foreground shadow-overlay backdrop:bg-foreground/40',
		SIZE_CLASSES[size],
		variant === 'panel'
			? 'mr-0 ml-auto h-dvh max-h-dvh border-l'
			: 'm-auto max-h-[calc(100dvh-2rem)] rounded-card border'
	]}
>
	{#if open}
		<div class="flex h-full max-h-[inherit] flex-col">
			<header class="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
				<div class="min-w-0">
					<h2 id="{uid}-title" class="text-base font-semibold">{title}</h2>
					{#if description}
						<p id="{uid}-description" class="mt-1 text-sm text-secondary">{description}</p>
					{/if}
				</div>
				<button
					type="button"
					aria-label="Close dialog"
					onclick={() => dialog?.close()}
					class="rounded-control p-1 text-muted hover:bg-subtle hover:text-foreground"
				>
					<X size={18} aria-hidden="true" />
				</button>
			</header>
			<div class="min-h-0 flex-1 overflow-y-auto px-5 py-4">
				{@render children()}
			</div>
			{#if footer}
				<footer class="flex flex-wrap justify-end gap-2 border-t border-border px-5 py-3">
					{@render footer()}
				</footer>
			{/if}
		</div>
	{/if}
</dialog>
