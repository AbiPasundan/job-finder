<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { IconComponent } from '../../types';

	interface Props {
		label: string;
		value: string | number;
		icon?: IconComponent;
		/** Supporting line under the value. */
		children?: Snippet;
		class?: string;
	}

	let { label, value, icon: Icon, children, class: className = '' }: Props = $props();
</script>

<div class={['flex flex-col gap-2 rounded-card border border-border bg-surface p-5', className]}>
	<div class="flex items-center justify-between gap-3">
		<p class="text-xs font-semibold tracking-[0.6px] text-secondary uppercase">{label}</p>
		{#if Icon}
			<span
				class="inline-flex size-8 shrink-0 items-center justify-center rounded-control bg-primary-soft text-primary-strong"
			>
				<Icon size={16} aria-hidden="true" />
			</span>
		{/if}
	</div>
	<p class="text-3xl leading-[38px] font-bold tracking-[-0.75px] text-foreground tabular-nums">
		{value}
	</p>
	{#if children}
		<div class="flex items-center gap-1.5 text-xs font-medium text-secondary">
			{@render children()}
		</div>
	{/if}
</div>
