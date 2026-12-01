<script lang="ts">
	import Button from '../button/Button.svelte';

	interface Props {
		shown: number;
		total: number;
		/** Plural noun for the counter, e.g. "jobs". */
		noun?: string;
		loading?: boolean;
		onloadmore: () => void;
	}

	let { shown, total, noun = 'results', loading = false, onloadmore }: Props = $props();
</script>

<div class="flex flex-col items-center gap-2 py-4">
	<p class="text-xs text-muted tabular-nums" aria-live="polite">
		Showing {Math.min(shown, total)} of {total}
		{noun}
	</p>
	{#if shown < total}
		<Button variant="outline" size="sm" {loading} onclick={onloadmore}>Load more</Button>
	{/if}
</div>
