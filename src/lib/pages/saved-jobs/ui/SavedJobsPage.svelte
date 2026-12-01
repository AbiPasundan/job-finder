<script lang="ts">
	import Bookmark from '@lucide/svelte/icons/bookmark';
	import { resolve } from '$app/paths';
	import { Button, EmptyState, PageHeader } from '#shared/ui';
	import { JobBrowser } from '#widgets/job-browser';
</script>

<svelte:head>
	<title>Saved Jobs · Job Finder</title>
</svelte:head>

<PageHeader title="Saved Jobs" subtitle="Jobs you bookmarked for later." />

<JobBrowser path="/saved" fixedStatuses={['SAVED']}>
	{#snippet empty()}
		<EmptyState
			icon={Bookmark}
			title="No saved jobs"
			description="Save interesting jobs to find them here again."
		>
			{#snippet action()}
				<Button href={resolve('/discover')} variant="outline">Discover jobs</Button>
			{/snippet}
		</EmptyState>
	{/snippet}
</JobBrowser>
