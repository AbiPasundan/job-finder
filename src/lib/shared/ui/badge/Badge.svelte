<script lang="ts" module>
	export type BadgeVariant = 'neutral' | 'primary' | 'info' | 'success' | 'warning' | 'destructive';
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		variant?: BadgeVariant;
		class?: string;
		children: Snippet;
	}

	let { variant = 'neutral', class: className = '', children }: Props = $props();

	const VARIANT_CLASSES: Record<BadgeVariant, string> = {
		neutral: 'bg-subtle text-foreground/80',
		primary: 'bg-primary-soft text-primary',
		info: 'bg-info-soft text-info',
		success: 'bg-success-soft text-success',
		warning: 'bg-warning-soft text-warning',
		destructive: 'bg-destructive-soft text-destructive'
	};
</script>

<span
	class={[
		'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap',
		VARIANT_CLASSES[variant],
		className
	]}
>
	{@render children()}
</span>
