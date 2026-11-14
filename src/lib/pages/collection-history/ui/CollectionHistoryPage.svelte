<script lang="ts">
	import History from '@lucide/svelte/icons/history';
	import { Card, EmptyState, PageHeader } from '#shared/ui';
</script>

<svelte:head>
	<title>Collection History · Job Finder</title>
</svelte:head>

<PageHeader title="Collection History" subtitle="Results of every job collection run." />

<Card>
	<EmptyState
		icon={History}
		title="No collection runs yet"
		description="Each collection run and its results will be recorded here."
	/>
</Card>
