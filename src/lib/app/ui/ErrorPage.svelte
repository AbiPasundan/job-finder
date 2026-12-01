<script lang="ts">
	import CircleAlert from '@lucide/svelte/icons/circle-alert';
	import FileQuestion from '@lucide/svelte/icons/file-question';
	import { resolve } from '$app/paths';
	import { Button } from '#shared/ui';

	interface Props {
		status: number;
	}

	let { status }: Props = $props();

	let notFound = $derived(status === 404);
	let title = $derived(notFound ? 'Page not found' : 'Something went wrong');
	let Icon = $derived(notFound ? FileQuestion : CircleAlert);
</script>

<svelte:head>
	<title>{title} · Job Finder</title>
</svelte:head>

<div class="flex flex-col items-center px-6 py-16 text-center">
	<span
		class={[
			'mb-4 inline-flex size-12 items-center justify-center rounded-full',
			notFound ? 'bg-primary-soft text-primary-strong' : 'bg-danger-soft text-destructive'
		]}
	>
		<Icon size={22} aria-hidden="true" />
	</span>
	<h1 class="text-2xl leading-8 font-semibold tracking-[-0.6px] text-foreground">{title}</h1>
	<p class="mt-2 max-w-md text-sm text-secondary">
		{notFound
			? 'The page you are looking for does not exist or has been moved.'
			: 'An unexpected error occurred. Your saved data has not been changed.'}
	</p>
	<div class="mt-6 flex flex-wrap justify-center gap-2">
		{#if !notFound}
			<Button variant="outline" onclick={() => location.reload()}>Reload page</Button>
		{/if}
		<Button href={resolve('/')}>Back to Dashboard</Button>
	</div>
</div>
