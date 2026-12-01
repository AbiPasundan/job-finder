<script lang="ts" module>
	export type BadgeVariant = 'neutral' | 'primary' | 'info' | 'success' | 'warning' | 'destructive';
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		variant?: BadgeVariant;
		/** Shows a leading status dot in the badge colour. */
		dot?: boolean;
		class?: string;
		children: Snippet;
	}

	let { variant = 'neutral', dot = false, class: className = '', children }: Props = $props();

	const VARIANT_CLASSES: Record<BadgeVariant, string> = {
		neutral: 'border-neutral-line bg-neutral-soft text-neutral',
		primary: 'border-accent-line bg-accent-soft text-accent',
		info: 'border-info-line bg-info-soft text-info',
		success: 'border-success-line bg-success-soft text-success',
		warning: 'border-warning-line bg-warning-soft text-warning',
		destructive: 'border-danger-line bg-danger-soft text-danger'
	};
</script>

<span
	class={[
		'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold whitespace-nowrap',
		VARIANT_CLASSES[variant],
		className
	]}
>
	{#if dot}<span class="size-1.5 shrink-0 rounded-full bg-current" aria-hidden="true"></span>{/if}
	{@render children()}
</span>
