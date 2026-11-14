<script lang="ts">
	import SlidersHorizontal from '@lucide/svelte/icons/sliders-horizontal';
	import { Card, EmptyState, PageHeader } from '#shared/ui';
</script>

<svelte:head>
	<title>Preferences · Job Finder</title>
</svelte:head>

<PageHeader title="Preferences" subtitle="Tell Job Finder what kind of work you are looking for." />

<Card>
	<EmptyState
		icon={SlidersHorizontal}
		title="No preferences set"
		description="Your job search preferences will be configured here."
	/>
</Card>
