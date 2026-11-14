<script lang="ts">
	import Rss from '@lucide/svelte/icons/rss';
	import { Card, EmptyState, PageHeader } from '#shared/ui';
</script>

<svelte:head>
	<title>Sources · Job Finder</title>
</svelte:head>

<PageHeader title="Sources" subtitle="Manage where Job Finder collects jobs from." />

<Card>
	<EmptyState
		icon={Rss}
		title="No sources configured"
		description="Job sources and their collection status will be listed here."
	/>
</Card>
