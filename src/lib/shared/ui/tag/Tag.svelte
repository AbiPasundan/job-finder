<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		/** `primary` highlights a tag (e.g. a matched skill), `success` marks a positive value. */
		variant?: 'neutral' | 'primary' | 'success';
		class?: string;
		children: Snippet;
	}

	let { variant = 'neutral', class: className = '', children }: Props = $props();

	const VARIANT_CLASSES = {
		neutral: 'border-border bg-subtle text-foreground',
		primary: 'border-accent-line bg-subtle text-primary-strong',
		success: 'border-success-line bg-success-soft text-success'
	};
</script>

<span
	class={[
		'inline-flex items-center gap-1.5 rounded-tag border px-2.5 py-1 text-xs font-medium whitespace-nowrap',
		VARIANT_CLASSES[variant],
		className
	]}
>
	{@render children()}
</span>
