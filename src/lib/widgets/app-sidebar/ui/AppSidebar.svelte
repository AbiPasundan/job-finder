<script lang="ts">
	import Sparkles from '@lucide/svelte/icons/sparkles';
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
		/** Health of the enabled job sources, shown as a dot next to "Sources". */
		sourcesStatus?: 'healthy' | 'failing';
		profile?: { name: string; email?: string };
	}

	let {
		open = $bindable(false),
		recommendationCount = 0,
		sourcesStatus,
		profile
	}: Props = $props();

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
	<div class="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-4">
		<div class="flex items-center gap-3 border-b border-subtle pb-[9px]">
			<span
				class="inline-flex size-9 shrink-0 items-center justify-center rounded-control bg-primary text-primary-foreground"
			>
				<Sparkles size={18} aria-hidden="true" />
			</span>
			<div class="min-w-0 flex-1">
				<div class="flex items-center gap-1.5">
					<p class="truncate text-base leading-6 font-bold tracking-[-0.4px] text-foreground">
						{APP_NAME}
					</p>
					<span
						class="rounded-tag bg-primary-soft px-1.5 py-0.5 text-[10px] leading-[12.5px] font-semibold text-primary-strong uppercase"
					>
						v{APP_VERSION}
					</span>
				</div>
				<p class="truncate text-xs leading-4 text-secondary">AI Career Engine</p>
			</div>
			<button
				type="button"
				aria-label="Close navigation"
				onclick={() => (open = false)}
				class="rounded-control p-1 text-secondary hover:bg-subtle hover:text-foreground lg:hidden"
			>
				<X size={18} aria-hidden="true" />
			</button>
		</div>

		<nav class="flex flex-col gap-5">
			{#each NAV_SECTIONS as section (section.label)}
				<div class="flex flex-col gap-1">
					<p
						class="px-3 text-[11px] leading-[16.5px] font-semibold tracking-[0.55px] text-muted uppercase"
					>
						{section.label}
					</p>
					<ul class="flex flex-col gap-1">
						{#each section.items as item (item.path)}
							{@const active = item.path === activePath}
							<li>
								<a
									href={resolve(item.path)}
									aria-current={active ? 'page' : undefined}
									class={[
										'flex items-center gap-3 rounded-control px-3 py-2 text-sm leading-5 font-medium transition-colors',
										active
											? 'bg-primary-soft text-primary-strong'
											: 'text-secondary hover:bg-subtle hover:text-foreground'
									]}
								>
									<item.icon size={18} class="shrink-0" aria-hidden="true" />
									<span class="min-w-0 flex-1 truncate">{item.label}</span>
									{#if item.path === '/recommendations' && recommendationCount > 0}
										<span
											class="rounded-full bg-primary-tint px-1.5 py-0.5 text-[10px] leading-[15px] font-semibold text-primary-strong tabular-nums"
										>
											{recommendationCount}<span class="sr-only"> recommended jobs</span>
										</span>
									{/if}
									{#if item.path === '/sources' && sourcesStatus}
										<span
											class={[
												'size-2 shrink-0 rounded-full',
												sourcesStatus === 'healthy' ? 'bg-success-dot' : 'bg-destructive'
											]}
										>
											<span class="sr-only">
												{sourcesStatus === 'healthy'
													? 'Sources are healthy'
													: 'A source reported a problem'}
											</span>
										</span>
									{/if}
								</a>
							</li>
						{/each}
					</ul>
				</div>
			{/each}
		</nav>
	</div>

	<div class="shrink-0 border-t border-border px-3 pt-[13px] pb-3">
		<a
			href={resolve('/cv')}
			class="flex items-center gap-2.5 rounded-control p-2 transition-colors hover:bg-subtle"
		>
			<Avatar name={profile?.name ?? ''} size="sm" />
			<span class="min-w-0 flex-1 text-xs leading-4">
				{#if profile}
					<span class="block truncate font-semibold text-foreground">{profile.name}</span>
					{#if profile.email}
						<span class="block truncate text-muted">{profile.email}</span>
					{/if}
				{:else}
					<span class="block truncate font-semibold text-foreground">Set up your profile</span>
					<span class="block truncate text-muted">Upload a CV to get started</span>
				{/if}
			</span>
		</a>
	</div>
</aside>
