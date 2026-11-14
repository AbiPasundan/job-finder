<script lang="ts">
	import Briefcase from '@lucide/svelte/icons/briefcase';
	import { Card, EmptyState, PageHeader } from '#shared/ui';
</script>

<svelte:head>
	<title>Applications · Job Finder</title>
</svelte:head>

<PageHeader
	title="Applications"
	subtitle="Track your job applications, monitor progress, and stay organized throughout your job search."
/>

<Card>
	<EmptyState
		icon={Briefcase}
		title="No applications yet"
		description="Start tracking your job applications to stay organized and never miss an opportunity."
	/>
</Card>
