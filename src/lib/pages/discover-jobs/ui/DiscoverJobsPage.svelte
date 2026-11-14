<script lang="ts">
	import Search from '@lucide/svelte/icons/search';
	import { Card, EmptyState, PageHeader } from '#shared/ui';
</script>

<svelte:head>
	<title>Discover Jobs · Job Finder</title>
</svelte:head>

<PageHeader
	title="Discover Jobs"
	subtitle="Search and filter the jobs collected from your sources."
/>

<Card>
	<EmptyState
		icon={Search}
		title="No jobs collected yet"
		description="Jobs appear here after the first collection from your enabled sources."
	/>
</Card>
