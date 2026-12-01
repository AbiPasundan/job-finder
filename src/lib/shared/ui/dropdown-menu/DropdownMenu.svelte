<script lang="ts" module>
	export interface DropdownMenuItem {
		label: string;
		onselect?: () => void;
		/** Renders the item as a link. Internal paths must already be resolved by the caller. */
		href?: string;
		destructive?: boolean;
		disabled?: boolean;
	}
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import { tick } from 'svelte';

	interface Props {
		/** Accessible name of the trigger button. */
		label: string;
		items: DropdownMenuItem[];
		align?: 'start' | 'end';
		triggerClass?: string;
		children: Snippet;
	}

	let {
		label,
		items,
		align = 'end',
		triggerClass = 'rounded-control p-1.5 text-muted hover:bg-subtle hover:text-foreground',
		children
	}: Props = $props();

	let open = $state(false);
	let trigger = $state<HTMLButtonElement>();
	let menu = $state<HTMLDivElement>();

	function menuItems(): HTMLElement[] {
		return Array.from(menu?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
	}

	async function openMenu() {
		open = true;
		await tick();
		menuItems()[0]?.focus();
	}

	function closeMenu(restoreFocus: boolean) {
		open = false;
		if (restoreFocus) trigger?.focus();
	}

	function handleKeydown(event: KeyboardEvent) {
		if (!open) return;

		if (event.key === 'Escape') {
			event.preventDefault();
			closeMenu(true);
			return;
		}

		if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;

		event.preventDefault();
		const elements = menuItems();
		const current = elements.indexOf(document.activeElement as HTMLElement);
		const step = event.key === 'ArrowDown' ? 1 : -1;
		elements[(current + step + elements.length) % elements.length]?.focus();
	}

	function handleFocusOut(event: FocusEvent) {
		const next = event.relatedTarget;
		if (next instanceof Node && event.currentTarget instanceof Node) {
			if (event.currentTarget.contains(next)) return;
		}
		open = false;
	}

	function select(item: DropdownMenuItem) {
		closeMenu(true);
		item.onselect?.();
	}

	const ITEM_CLASSES =
		'block w-full rounded-md px-3 py-1.5 text-left text-sm hover:bg-subtle focus:bg-subtle focus:outline-none disabled:pointer-events-none disabled:opacity-50';
</script>

<div
	class="relative inline-block"
	onkeydown={handleKeydown}
	onfocusout={handleFocusOut}
	role="presentation"
>
	<button
		bind:this={trigger}
		type="button"
		aria-label={label}
		aria-haspopup="menu"
		aria-expanded={open}
		onclick={() => (open ? closeMenu(false) : openMenu())}
		class={triggerClass}
	>
		{@render children()}
	</button>

	{#if open}
		<div
			bind:this={menu}
			role="menu"
			aria-label={label}
			class={[
				'absolute z-30 mt-1 min-w-44 rounded-control border border-border bg-surface p-1 shadow-overlay',
				align === 'end' ? 'right-0' : 'left-0'
			]}
		>
			{#each items as item (item.label)}
				{#if item.href}
					<!-- eslint-disable svelte/no-navigation-without-resolve -- callers pass resolved or external URLs -->
					<a
						role="menuitem"
						href={item.href}
						onclick={() => closeMenu(false)}
						class={[ITEM_CLASSES, 'text-foreground']}
					>
						{item.label}
					</a>
					<!-- eslint-enable svelte/no-navigation-without-resolve -->
				{:else}
					<button
						type="button"
						role="menuitem"
						disabled={item.disabled}
						onclick={() => select(item)}
						class={[ITEM_CLASSES, item.destructive ? 'text-destructive' : 'text-foreground']}
					>
						{item.label}
					</button>
				{/if}
			{/each}
		</div>
	{/if}
</div>
