<script lang="ts">
	import Search from '@lucide/svelte/icons/search';
	import { resolve } from '$app/paths';
	import { Button, EmptyState, PageHeader } from '#shared/ui';
	import { JobBrowser } from '#widgets/job-browser';
</script>

<svelte:head>
	<title>Discover Jobs · Job Finder</title>
</svelte:head>

<PageHeader
	title="Discover Jobs"
	subtitle="Search and filter the jobs collected from your sources."
/>

<JobBrowser path="/discover">
	{#snippet empty()}
		<EmptyState
			icon={Search}
			title="No jobs collected yet"
			description="Jobs appear here after the first collection from your enabled sources."
		>
			{#snippet action()}
				<Button href={resolve('/sources')} variant="outline">Go to sources</Button>
			{/snippet}
		</EmptyState>
	{/snippet}
</JobBrowser>
