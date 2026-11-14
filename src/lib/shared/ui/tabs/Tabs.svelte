<script lang="ts" generics="T extends string">
	import type { Snippet } from 'svelte';

	interface Props {
		/** Accessible name of the tab list. */
		label: string;
		tabs: readonly { id: T; label: string; count?: number }[];
		value: T;
		/** Renders the panel of the active tab. */
		children: Snippet<[T]>;
		class?: string;
	}

	const uid = $props.id();

	let { label, tabs, value = $bindable(), children, class: className = '' }: Props = $props();

	let tablist = $state<HTMLDivElement>();

	function handleKeydown(event: KeyboardEvent) {
		if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;

		event.preventDefault();
		const index = tabs.findIndex((tab) => tab.id === value);
		const step = event.key === 'ArrowRight' ? 1 : -1;
		const next = tabs[(index + step + tabs.length) % tabs.length];
		value = next.id;
		tablist?.querySelector<HTMLElement>(`#${CSS.escape(`${uid}-tab-${next.id}`)}`)?.focus();
	}
</script>

<div class={className}>
	<div
		bind:this={tablist}
		role="tablist"
		aria-label={label}
		class="flex gap-1 overflow-x-auto border-b border-border"
	>
		{#each tabs as tab (tab.id)}
			<button
				type="button"
				role="tab"
				id="{uid}-tab-{tab.id}"
				aria-selected={value === tab.id}
				aria-controls="{uid}-panel"
				tabindex={value === tab.id ? 0 : -1}
				onclick={() => (value = tab.id)}
				onkeydown={handleKeydown}
				class={[
					'-mb-px inline-flex items-center gap-2 border-b-2 px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors',
					value === tab.id
						? 'border-primary text-primary'
						: 'border-transparent text-muted hover:text-foreground'
				]}
			>
				{tab.label}
				{#if tab.count !== undefined}
					<span class="rounded-full bg-subtle px-1.5 text-xs text-muted tabular-nums"
						>{tab.count}</span
					>
				{/if}
			</button>
		{/each}
	</div>
	<div role="tabpanel" id="{uid}-panel" aria-labelledby="{uid}-tab-{value}" class="pt-4">
		{@render children(value)}
	</div>
</div>
