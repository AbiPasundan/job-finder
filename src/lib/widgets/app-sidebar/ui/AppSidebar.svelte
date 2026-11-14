<script lang="ts">
	import BriefcaseBusiness from '@lucide/svelte/icons/briefcase-business';
	import X from '@lucide/svelte/icons/x';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { APP_NAME, APP_VERSION, NAV_SECTIONS, getActiveNavPath } from '#shared/config';
	import { Avatar } from '#shared/ui';

	interface Props {
		/** Whether the off-canvas drawer is open. Only relevant below the `lg` breakpoint. */
		open?: boolean;
		/** Number of recommended jobs, shown as a badge when greater than zero. */
		recommendationCount?: number;
		profile?: { name: string; email?: string };
	}

	let { open = $bindable(false), recommendationCount = 0, profile }: Props = $props();

	let activePath = $derived(getActiveNavPath(page.route.id));

	// Navigating always dismisses the mobile drawer.
	$effect(() => {
		void page.url.pathname;
		open = false;
	});
</script>

<svelte:window
	onkeydown={(event) => {
		if (event.key === 'Escape') open = false;
	}}
/>

{#if open}
	<button
		type="button"
		aria-label="Close navigation"
		tabindex="-1"
		onclick={() => (open = false)}
		class="fixed inset-0 z-30 bg-foreground/40 lg:hidden"
	></button>
{/if}

<aside
	aria-label="Main navigation"
	class={[
		'fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-border bg-surface transition-transform lg:visible lg:translate-x-0',
		open ? 'visible translate-x-0' : 'invisible -translate-x-full'
	]}
>
	<div class="flex h-16 shrink-0 items-center gap-3 border-b border-border px-4">
		<span
			class="inline-flex size-9 shrink-0 items-center justify-center rounded-control bg-primary text-primary-foreground"
		>
			<BriefcaseBusiness size={18} aria-hidden="true" />
		</span>
		<div class="min-w-0 flex-1">
			<p class="truncate text-sm leading-tight font-semibold text-foreground">{APP_NAME}</p>
			<p class="truncate text-xs text-muted">AI Career Engine</p>
		</div>
		<span class="rounded-full bg-subtle px-1.5 py-0.5 text-[10px] font-medium text-muted uppercase">
			v{APP_VERSION}
		</span>
		<button
			type="button"
			aria-label="Close navigation"
			onclick={() => (open = false)}
			class="rounded-control p-1 text-muted hover:bg-subtle hover:text-foreground lg:hidden"
		>
			<X size={18} aria-hidden="true" />
		</button>
	</div>

	<nav class="flex-1 overflow-y-auto px-3 py-4">
		{#each NAV_SECTIONS as section (section.label)}
			<div class="mb-5 last:mb-0">
				<p class="mb-1.5 px-3 text-[11px] font-semibold tracking-wider text-muted uppercase">
					{section.label}
				</p>
				<ul class="flex flex-col gap-0.5">
					{#each section.items as item (item.path)}
						{@const active = item.path === activePath}
						<li>
							<a
								href={resolve(item.path)}
								aria-current={active ? 'page' : undefined}
								class={[
									'flex items-center gap-3 rounded-control px-3 py-2 text-sm font-medium transition-colors',
									active
										? 'bg-primary-soft text-primary'
										: 'text-muted hover:bg-subtle hover:text-foreground'
								]}
							>
								<item.icon size={18} class="shrink-0" aria-hidden="true" />
								<span class="min-w-0 flex-1 truncate">{item.label}</span>
								{#if item.path === '/recommendations' && recommendationCount > 0}
									<span
										class="rounded-full bg-primary px-1.5 py-0.5 text-[11px] leading-none font-semibold text-primary-foreground tabular-nums"
									>
										{recommendationCount}<span class="sr-only"> recommended jobs</span>
									</span>
								{/if}
							</a>
						</li>
					{/each}
				</ul>
			</div>
		{/each}
	</nav>

	<div class="shrink-0 border-t border-border p-3">
		<a
			href={resolve('/cv')}
			class="flex items-center gap-3 rounded-control p-2 transition-colors hover:bg-subtle"
		>
			<Avatar name={profile?.name ?? ''} size="sm" />
			<span class="min-w-0 flex-1">
				{#if profile}
					<span class="block truncate text-sm font-medium text-foreground">{profile.name}</span>
					{#if profile.email}
						<span class="block truncate text-xs text-muted">{profile.email}</span>
					{/if}
				{:else}
					<span class="block truncate text-sm font-medium text-foreground">Set up your profile</span
					>
					<span class="block truncate text-xs text-muted">Upload a CV to get started</span>
				{/if}
			</span>
		</a>
	</div>
</aside>
