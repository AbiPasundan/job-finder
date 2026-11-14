<script lang="ts">
	import FileText from '@lucide/svelte/icons/file-text';
	import { Card, EmptyState, PageHeader } from '#shared/ui';
</script>

<svelte:head>
	<title>My CV · Job Finder</title>
</svelte:head>

<PageHeader title="My CV" subtitle="Upload your CV and manage your candidate profile." />

<Card>
	<EmptyState
		icon={FileText}
		title="No CV uploaded"
		description="Upload a PDF or DOCX CV to build your candidate profile."
	/>
</Card>
