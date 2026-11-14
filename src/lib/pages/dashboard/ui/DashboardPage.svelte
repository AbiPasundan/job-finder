<script lang="ts">
	import LayoutDashboard from '@lucide/svelte/icons/layout-dashboard';
	import { Card, EmptyState, PageHeader } from '#shared/ui';
</script>

<svelte:head>
	<title>Dashboard · Job Finder</title>
</svelte:head>

<PageHeader title="Dashboard" subtitle="Overview of your job search activity." />

<Card>
	<EmptyState
		icon={LayoutDashboard}
		title="No activity yet"
		description="Collected jobs, matches and applications will be summarized here."
	/>
</Card>
