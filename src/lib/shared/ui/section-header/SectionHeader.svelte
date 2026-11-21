<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		title: string;
		subtitle?: string;
		/** Heading level of the title; the visual size does not change. */
		level?: 2 | 3;
		actions?: Snippet;
		class?: string;
	}

	let { title, subtitle, level = 2, actions, class: className = '' }: Props = $props();
</script>

<div class={['flex flex-wrap items-center justify-between gap-x-4 gap-y-2', className]}>
	<div class="min-w-0">
		<svelte:element this={`h${level}`} class="text-base leading-6 font-semibold text-foreground">
			{title}
		</svelte:element>
		{#if subtitle}
			<p class="text-xs leading-4 text-secondary">{subtitle}</p>
		{/if}
	</div>
	{#if actions}
		<div class="flex flex-wrap items-center gap-2">{@render actions()}</div>
	{/if}
</div>
