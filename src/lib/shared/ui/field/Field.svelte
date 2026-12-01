<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		id: string;
		label: string;
		hint?: string;
		error?: string;
		required?: boolean;
		hideLabel?: boolean;
		class?: string;
		children: Snippet;
	}

	let {
		id,
		label,
		hint,
		error,
		required = false,
		hideLabel = false,
		class: className = '',
		children
	}: Props = $props();
</script>

<div class={['flex flex-col gap-1.5', className]}>
	<label for={id} class={['text-sm font-medium text-foreground', hideLabel && 'sr-only']}>
		{label}{#if required}<span class="text-destructive" aria-hidden="true">&nbsp;*</span>{/if}
	</label>
	{@render children()}
	{#if error}
		<p id="{id}-error" class="text-xs text-destructive">{error}</p>
	{:else if hint}
		<p id="{id}-hint" class="text-xs text-muted">{hint}</p>
	{/if}
</div>
