<script lang="ts">
	import Bookmark from '@lucide/svelte/icons/bookmark';
	import { Card, EmptyState, PageHeader } from '#shared/ui';
</script>

<svelte:head>
	<title>Saved Jobs · Job Finder</title>
</svelte:head>

<PageHeader title="Saved Jobs" subtitle="Jobs you bookmarked for later." />

<Card>
	<EmptyState
		icon={Bookmark}
		title="No saved jobs"
		description="Save interesting jobs to find them here again."
	/>
</Card>
