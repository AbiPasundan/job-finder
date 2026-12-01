<script lang="ts">
	import { resolve } from '$app/paths';
	import { CollectionSettings } from '#features/collect-jobs';
	import { matching } from '#features/calculate-job-match';
	import { DataManagement } from '#features/manage-data';
	import { SourceToggles } from '#features/manage-job-sources';
	import { APP_NAME, APP_VERSION, uiPreferences } from '#shared/config';
	import { getUserMessage } from '#shared/lib/errors';
	import { Card, PageHeader, SectionHeader, Select, toast } from '#shared/ui';

	let display = $state(uiPreferences.read());

	const PAGE_SIZES = [10, 20, 50, 100].map((size) => ({
		value: String(size),
		label: `${size} jobs`
	}));

	function savePageSize(value: string) {
		try {
			uiPreferences.write({ ...display, jobListPageSize: Number(value) });
			display = uiPreferences.read();
			toast.success('Display settings saved.');
		} catch (error) {
			toast.error(getUserMessage(error));
		}
	}
</script>

<svelte:head>
	<title>Settings · Job Finder</title>
</svelte:head>

<PageHeader title="Settings" subtitle="Application settings and data management." />

<div class="flex flex-col gap-6">
	<Card>
		<SectionHeader
			title="Collection"
			subtitle="Automatic collection runs only while Job Finder is open in this browser."
			class="mb-4"
		/>
		<div class="flex flex-col gap-5">
			<CollectionSettings />
			<SourceToggles />
			<p class="text-sm text-muted">
				Keywords, locations and result limits per source are set on
				<a
					href={resolve('/sources')}
					class="text-primary-strong underline underline-offset-2 hover:no-underline">Sources</a
				>.
			</p>
		</div>
	</Card>

	<Card>
		<SectionHeader title="Matching" class="mb-2" />
		<p class="text-sm text-secondary">
			The minimum match score, excluded keywords and other matching options are part of your
			<a
				href={resolve('/preferences')}
				class="text-primary-strong underline underline-offset-2 hover:no-underline">Preferences</a
			>.
		</p>
	</Card>

	<Card>
		<SectionHeader title="Display" class="mb-4" />
		<Select
			label="Jobs loaded per page"
			value={String(display.jobListPageSize)}
			options={PAGE_SIZES}
			onchange={(event) => savePageSize(event.currentTarget.value)}
			class="max-w-xs"
		/>
	</Card>

	<Card>
		<SectionHeader title="Data" class="mb-4" />
		<!-- Imported jobs or profile data need matching. -->
		<DataManagement onimported={() => void matching.refresh()} />
	</Card>

	<Card>
		<SectionHeader title="About" class="mb-2" />
		<p class="text-sm text-secondary">
			{APP_NAME} version {APP_VERSION}. A personal, local-first job finder: your CV, jobs and
			applications are stored only in this browser and are never sent to a server.
		</p>
	</Card>
</div>
