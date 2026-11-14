<script lang="ts">
	import Sparkles from '@lucide/svelte/icons/sparkles';
	import { Card, EmptyState, PageHeader } from '#shared/ui';
</script>

<svelte:head>
	<title>Recommendations · Job Finder</title>
</svelte:head>

<PageHeader
	title="Recommendations"
	subtitle="Jobs ranked by how well they match your CV and preferences."
/>

<Card>
	<EmptyState
		icon={Sparkles}
		title="No recommendations available"
		description="Recommendations appear once jobs have been collected and matched against your profile."
	/>
</Card>
