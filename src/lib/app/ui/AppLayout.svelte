<script lang="ts">
	import '../styles/app.css';
	import { onMount, type Snippet } from 'svelte';
	import { startCollectionScheduler } from '#features/collect-jobs';
	import { openDatabase } from '#shared/lib/database';
	import { getUserMessage } from '#shared/lib/errors';
	import { ErrorState, ToastContainer } from '#shared/ui';
	import { AppHeader } from '#widgets/app-header';
	import { AppSidebar } from '#widgets/app-sidebar';

	interface Props {
		children: Snippet;
	}

	let { children }: Props = $props();

	let sidebarOpen = $state(false);
	let storageError = $state<string>();

	// Opening once at startup reports blocked or unsupported IndexedDB before any page needs it.
	onMount(() => {
		let stopScheduler: (() => void) | undefined;
		openDatabase()
			.then(() => (stopScheduler = startCollectionScheduler()))
			.catch((error: unknown) => {
				console.error('[database] Failed to open', error);
				storageError = getUserMessage(error);
			});
		return () => stopScheduler?.();
	});
</script>

<a
	href="#main-content"
	class="sr-only z-50 rounded-control bg-primary px-3 py-2 text-sm font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
>
	Skip to main content
</a>

<AppSidebar bind:open={sidebarOpen} />

<div class="flex min-h-dvh flex-col lg:pl-64">
	<AppHeader onmenuclick={() => (sidebarOpen = true)} />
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
