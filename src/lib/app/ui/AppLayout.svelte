<script lang="ts">
	import '../styles/app.css';
	import { onMount, untrack, type Snippet } from 'svelte';
	import { matching } from '#features/calculate-job-match';
	import { collection, startCollectionScheduler } from '#features/collect-jobs';
	import { openDatabase } from '#shared/lib/database';
	import { getUserMessage } from '#shared/lib/errors';
	import { ErrorState, ToastContainer } from '#shared/ui';
	import { AppHeader } from '#widgets/app-header';
	import { AppSidebar } from '#widgets/app-sidebar';
	import { loadShellSummary, type ShellSummary } from '../model/shell-summary';

	interface Props {
		children: Snippet;
	}

	let { children }: Props = $props();

	let sidebarOpen = $state(false);
	let storageError = $state<string>();
	let summary = $state<ShellSummary>({ hasCollectionAlert: false });

	// Opening once at startup reports blocked or unsupported IndexedDB before any page needs it.
	onMount(() => {
		let stopScheduler: (() => void) | undefined;
		openDatabase()
			.then(() => {
				stopScheduler = startCollectionScheduler();
				void matching.refresh();
			})
			.catch((error: unknown) => {
				console.error('[database] Failed to open', error);
				storageError = getUserMessage(error);
			});
		return () => stopScheduler?.();
	});

	// New or changed jobs need matching; unchanged ones are skipped by their input hash.
	$effect(() => {
		// untrack: refresh() reads matching state; tracking it would re-run this effect forever.
		if (collection.lastRun?.completedAt) untrack(() => void matching.refresh());
	});

	// The sidebar and header show live counts; they follow every recalculation and collection.
	$effect(() => {
		void matching.completedAt;
		void collection.lastRun?.completedAt;
		untrack(() =>
			loadShellSummary()
				.then((loaded) => (summary = loaded))
				.catch((error: unknown) => console.error('[app] Failed to load the summary', error))
		);
	});
</script>

<a
	href="#main-content"
	class="sr-only z-50 rounded-control bg-primary px-3 py-2 text-sm font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
>
	Skip to main content
</a>

<!-- No recommendation badge yet: /recommendations is still a placeholder page, and a count
     leading to an empty page would mislead. -->
<AppSidebar
	bind:open={sidebarOpen}
	sourcesStatus={summary.sourcesStatus}
	profile={summary.profile}
/>

<div class="flex min-h-dvh flex-col lg:pl-64">
	<AppHeader
		onmenuclick={() => (sidebarOpen = true)}
		profileName={summary.profile?.name}
		hasCollectionAlert={summary.hasCollectionAlert}
	/>
	<main
		id="main-content"
		tabindex="-1"
		class="mx-auto w-full max-w-[1184px] flex-1 px-4 py-6 sm:px-6 lg:p-8"
	>
		{#if storageError}
			<ErrorState
				title="Storage unavailable"
				message={storageError}
				retryLabel="Reload"
				onretry={() => location.reload()}
			/>
		{:else}
			{@render children()}
		{/if}
	</main>
</div>

<ToastContainer />
