<script lang="ts">
	import '../styles/app.css';
	import type { Snippet } from 'svelte';
	import { ToastContainer } from '#shared/ui';
	import { AppHeader } from '#widgets/app-header';
	import { AppSidebar } from '#widgets/app-sidebar';

	interface Props {
		children: Snippet;
	}

	let { children }: Props = $props();

	let sidebarOpen = $state(false);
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
		class="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8"
	>
		{@render children()}
	</main>
</div>

<ToastContainer />
