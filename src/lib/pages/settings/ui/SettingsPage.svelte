<script lang="ts">
	import Settings from '@lucide/svelte/icons/settings';
	import { Card, EmptyState, PageHeader } from '#shared/ui';
</script>

<svelte:head>
	<title>Settings · Job Finder</title>
</svelte:head>

<PageHeader title="Settings" subtitle="Application settings and data management." />

<Card>
	<EmptyState
		icon={Settings}
		title="No settings available yet"
		description="Application settings and data management will be available here."
	/>
</Card>
