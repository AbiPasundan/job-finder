<script lang="ts">
	import Bell from '@lucide/svelte/icons/bell';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import CircleHelp from '@lucide/svelte/icons/circle-help';
	import Menu from '@lucide/svelte/icons/menu';
	import Search from '@lucide/svelte/icons/search';
	import type { Snippet } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { getBreadcrumbs } from '#shared/config';
	import { Avatar, DropdownMenu, Tooltip, getInitials } from '#shared/ui';

	interface Props {
		onmenuclick: () => void;
		profileName?: string;
		/** Highlights the collection activity link, e.g. after a run with failed sources. */
		hasCollectionAlert?: boolean;
		/** Global action shown before the icon buttons. */
		action?: Snippet;
	}

	let { onmenuclick, profileName, hasCollectionAlert = false, action }: Props = $props();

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

	const ICON_BUTTON_CLASSES =
		'relative inline-flex size-8 items-center justify-center rounded-control text-secondary hover:bg-subtle hover:text-foreground';
</script>

<svelte:window onkeydown={handleShortcut} />

<header
	class="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-border bg-surface/95 px-4 sm:px-6 lg:px-8"
>
	<div class="flex min-w-0 items-center gap-2">
		<button
			type="button"
			aria-label="Open navigation"
			onclick={onmenuclick}
			class={[ICON_BUTTON_CLASSES, 'lg:hidden']}
		>
			<Menu size={20} aria-hidden="true" />
		</button>

		<nav aria-label="Breadcrumb" class="min-w-0">
			<ol class="flex items-center gap-1.5 text-xs leading-4 font-medium">
				{#each breadcrumbs as crumb, index (crumb)}
					{@const last = index === breadcrumbs.length - 1}
					<li
						aria-current={last ? 'page' : undefined}
						class={[
							'flex items-center gap-1.5 truncate',
							last ? 'font-semibold text-foreground' : 'hidden text-muted sm:flex'
						]}
					>
						{crumb}
						{#if !last}<ChevronRight size={12} class="shrink-0" aria-hidden="true" />{/if}
					</li>
				{/each}
			</ol>
		</nav>
	</div>

	<div class="flex shrink-0 items-center gap-3">
		<form role="search" onsubmit={handleSearch} class="relative hidden md:block">
			<Search
				size={14}
				class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
				aria-hidden="true"
			/>
			<input
				bind:this={searchInput}
				bind:value={query}
				type="search"
				aria-label="Search jobs"
				placeholder="Search jobs…"
				class="h-8 w-72 rounded-control border-border bg-background py-0 pr-14 pl-9 text-xs text-foreground placeholder:text-muted focus:border-primary focus:ring-1 focus:ring-primary"
			/>
			<kbd
				class="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 rounded-tag border border-border bg-primary-soft px-1.5 py-0.5 font-mono text-[10px] leading-[15px] text-secondary"
			>
				{shortcutLabel}
			</kbd>
		</form>

		{#if action}{@render action()}{/if}

		<span class="hidden h-5 w-px bg-border md:block" aria-hidden="true"></span>

		<div class="flex items-center gap-1">
			<Tooltip text="Collection activity">
				<a
					href={resolve('/sources/history')}
					aria-label={hasCollectionAlert
						? 'Collection activity, the latest run reported problems'
						: 'Collection activity'}
					class={ICON_BUTTON_CLASSES}
				>
					<Bell size={16} aria-hidden="true" />
					{#if hasCollectionAlert}
						<span
							class="absolute top-1.5 right-1.5 size-2 rounded-full bg-destructive ring-2 ring-surface"
						></span>
					{/if}
				</a>
			</Tooltip>

			<Tooltip text="Help and about">
				<a href={resolve('/settings')} aria-label="Help and about" class={ICON_BUTTON_CLASSES}>
					<CircleHelp size={16} aria-hidden="true" />
				</a>
			</Tooltip>
		</div>

		<!-- The visible initials are part of the name, so voice control can use them (WCAG 2.5.3). -->
		<DropdownMenu
			label={profileName ? `${getInitials(profileName)}, open user menu` : 'Open user menu'}
			items={userMenu}
			triggerClass="rounded-full"
		>
			<Avatar name={profileName ?? ''} size="sm" />
		</DropdownMenu>
	</div>
</header>
