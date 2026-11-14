<script lang="ts">
	import Bell from '@lucide/svelte/icons/bell';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import CircleHelp from '@lucide/svelte/icons/circle-help';
	import Menu from '@lucide/svelte/icons/menu';
	import Search from '@lucide/svelte/icons/search';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { getBreadcrumbs } from '#shared/config';
	import { Avatar, DropdownMenu, Tooltip } from '#shared/ui';

	interface Props {
		onmenuclick: () => void;
		profileName?: string;
		/** Highlights the collection activity link, e.g. after a run with failed sources. */
		hasCollectionAlert?: boolean;
	}

	let { onmenuclick, profileName, hasCollectionAlert = false }: Props = $props();

	let breadcrumbs = $derived(getBreadcrumbs(page.route.id));
	let query = $state('');
	let searchInput = $state<HTMLInputElement>();

	const shortcutLabel = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘K' : 'Ctrl K';

	const userMenu = [
		{ label: 'My CV', href: resolve('/cv') },
		{ label: 'Preferences', href: resolve('/preferences') },
		{ label: 'Settings', href: resolve('/settings') }
	];

	function handleSearch(event: SubmitEvent) {
		event.preventDefault();
		const term = query.trim();
		goto(resolve(term ? `/discover?q=${encodeURIComponent(term)}` : '/discover'));
		query = '';
	}

	function handleShortcut(event: KeyboardEvent) {
		if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
			event.preventDefault();
			searchInput?.focus();
		}
	}

	const ICON_LINK_CLASSES =
		'relative inline-flex size-9 items-center justify-center rounded-control text-muted hover:bg-subtle hover:text-foreground';
</script>

<svelte:window onkeydown={handleShortcut} />

<header
	class="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border bg-surface px-4 sm:px-6"
>
	<button
		type="button"
		aria-label="Open navigation"
		onclick={onmenuclick}
		class="inline-flex size-9 items-center justify-center rounded-control text-muted hover:bg-subtle hover:text-foreground lg:hidden"
	>
		<Menu size={20} aria-hidden="true" />
	</button>

	<nav aria-label="Breadcrumb" class="min-w-0">
		<ol class="flex items-center gap-1.5 text-sm">
			{#each breadcrumbs as crumb, index (crumb)}
				{@const last = index === breadcrumbs.length - 1}
				<li
					aria-current={last ? 'page' : undefined}
					class={[
						'flex items-center gap-1.5 truncate',
						last ? 'font-medium text-foreground' : 'hidden text-muted sm:flex'
					]}
				>
					{crumb}
					{#if !last}<ChevronRight size={14} class="shrink-0" aria-hidden="true" />{/if}
				</li>
			{/each}
		</ol>
	</nav>

	<div class="ml-auto flex items-center gap-1.5">
		<form role="search" onsubmit={handleSearch} class="relative mr-1.5 hidden md:block">
			<Search
				size={16}
				class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
				aria-hidden="true"
			/>
			<input
				bind:this={searchInput}
				bind:value={query}
				type="search"
				aria-label="Search jobs"
				placeholder="Search jobs…"
				class="h-9 w-64 rounded-control border-border bg-background pr-14 pl-9 text-sm text-foreground placeholder:text-muted focus:border-primary focus:ring-1 focus:ring-primary"
			/>
			<kbd
				class="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 rounded border border-border bg-surface px-1.5 font-sans text-[10px] font-medium text-muted"
			>
				{shortcutLabel}
			</kbd>
		</form>

		<Tooltip text="Collection activity">
			<a
				href={resolve('/sources/history')}
				aria-label={hasCollectionAlert
					? 'Collection activity, the latest run reported problems'
					: 'Collection activity'}
				class={ICON_LINK_CLASSES}
			>
				<Bell size={18} aria-hidden="true" />
				{#if hasCollectionAlert}
					<span class="absolute top-2 right-2 size-2 rounded-full bg-destructive"></span>
				{/if}
			</a>
		</Tooltip>

		<Tooltip text="Help and about">
			<a href={resolve('/settings')} aria-label="Help and about" class={ICON_LINK_CLASSES}>
				<CircleHelp size={18} aria-hidden="true" />
			</a>
		</Tooltip>

		<DropdownMenu label="Open user menu" items={userMenu} triggerClass="ml-1 rounded-full">
			<Avatar name={profileName ?? ''} size="sm" />
		</DropdownMenu>
	</div>
</header>
