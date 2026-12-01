<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		padded?: boolean;
		class?: string;
		children: Snippet;
	}

	let { padded = true, class: className = '', children }: Props = $props();
</script>

<div class={['rounded-card border border-border bg-surface', padded && 'p-5', className]}>
	{@render children()}
</div>
