<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';
	import Spinner from '../spinner/Spinner.svelte';

	type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive';

	interface Props extends Omit<HTMLButtonAttributes, 'class'> {
		variant?: Variant;
		size?: 'sm' | 'md';
		loading?: boolean;
		/** Renders a link styled as a button. Internal paths must already be resolved by the caller. */
		href?: string;
		target?: string;
		rel?: string;
		class?: string;
		children: Snippet;
	}

	let {
		variant = 'primary',
		size = 'md',
		loading = false,
		disabled = false,
		type = 'button',
		href,
		target,
		rel,
		class: className = '',
		children,
		...rest
	}: Props = $props();

	const VARIANT_CLASSES: Record<Variant, string> = {
		primary: 'bg-primary text-primary-foreground hover:bg-primary-hover',
		secondary: 'bg-primary-soft text-primary-strong hover:bg-primary-tint',
		outline: 'border border-border bg-surface text-foreground hover:bg-subtle',
		ghost: 'text-secondary hover:bg-subtle hover:text-foreground',
		destructive: 'bg-destructive text-white hover:bg-destructive-hover'
	};

	let classes = $derived([
		'inline-flex shrink-0 items-center justify-center rounded-control font-medium whitespace-nowrap transition-colors',
		size === 'sm' ? 'h-[30px] gap-1.5 px-3 text-xs' : 'h-9 gap-2 px-4 text-sm',
		VARIANT_CLASSES[variant],
		className
	]);
</script>

{#if href}
	<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- callers pass resolved or external URLs -->
	<a {href} {target} {rel} class={classes}>
		{@render children()}
	</a>
{:else}
	<button
		{type}
		disabled={disabled || loading}
		aria-busy={loading ? 'true' : undefined}
		class={[classes, 'disabled:pointer-events-none disabled:opacity-50']}
		{...rest}
	>
		{#if loading}<Spinner size={size === 'sm' ? 12 : 16} />{/if}
		{@render children()}
	</button>
{/if}
