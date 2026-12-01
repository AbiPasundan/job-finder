<script lang="ts">
	import Briefcase from '@lucide/svelte/icons/briefcase';
	import CalendarClock from '@lucide/svelte/icons/calendar-clock';
	import Clock from '@lucide/svelte/icons/clock';
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import Trophy from '@lucide/svelte/icons/trophy';
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import {
		APPLICATION_STATUS_LABELS,
		APPLICATION_STATUS_VARIANTS,
		type Application
	} from '#entities/application';
	import { EMPLOYMENT_TYPE_LABELS } from '#entities/job';
	import {
		APPLICATION_SORTS,
		ApplicationPanel,
		DEFAULT_APPLICATION_QUERY,
		countApplications,
		loadApplicationRows,
		queryApplications,
		type ApplicationQuery,
		type ApplicationRow,
		type ApplicationSort
	} from '#features/track-application';
	import { getUserMessage } from '#shared/lib/errors';
	import { APPLICATION_STATUSES, EMPLOYMENT_TYPES, type ApplicationStatus } from '#shared/types';
	import {
		Badge,
		Button,
		Card,
		Dialog,
		EmptyState,
		ErrorState,
		Input,
		LoadingState,
		PageHeader,
		SectionHeader,
		Select,
		StatCard
	} from '#shared/ui';

	let loading = $state(true);
	let loadError = $state<string>();
	let rows = $state<ApplicationRow[]>([]);
	let query = $state<ApplicationQuery>({ ...DEFAULT_APPLICATION_QUERY });
	let selectedId = $state<string>();
	let detailOpen = $state(false);

	const counts = $derived(countApplications(rows));
	const visible = $derived(queryApplications(rows, query));
	const selected = $derived(rows.find((row) => row.application.id === selectedId));

	/** Pipeline order from DESIGN.md: progress first, closed outcomes last. */
	const PIPELINE: ApplicationStatus[] = ['APPLIED', 'INTERVIEW', 'OFFER', 'REJECTED', 'WITHDRAWN'];

	const SORT_LABELS: Record<ApplicationSort, string> = {
		updated: 'Recently updated',
		appliedNewest: 'Applied: newest first',
		appliedOldest: 'Applied: oldest first',
		company: 'Company A–Z'
	};
	const STATUS_OPTIONS = [
		{ value: '', label: 'All statuses' },
		...APPLICATION_STATUSES.map((status) => ({
			value: status,
			label: APPLICATION_STATUS_LABELS[status]
		}))
	];
	const DATE_OPTIONS = [
		{ value: '0', label: 'All time' },
		{ value: '7', label: 'Last 7 days' },
		{ value: '30', label: 'Last 30 days' },
		{ value: '90', label: 'Last 3 months' }
	];
	const TYPE_OPTIONS = [
		{ value: '', label: 'All types' },
		...EMPLOYMENT_TYPES.filter((type) => type !== 'UNKNOWN').map((type) => ({
			value: type,
			label: EMPLOYMENT_TYPE_LABELS[type]
		}))
	];

	const formatDate = (value: string | undefined) =>
		value ? new Date(value).toLocaleDateString(undefined, { dateStyle: 'medium' }) : '—';

	async function load() {
		loading = true;
		loadError = undefined;
		try {
			rows = await loadApplicationRows();
		} catch (error) {
			console.error('[applications] Failed to load', error);
			loadError = getUserMessage(error);
		} finally {
			loading = false;
		}
	}

	function open(row: ApplicationRow) {
		selectedId = row.application.id;
		detailOpen = true;
	}

	function replace(application: Application) {
		rows = rows.map((row) =>
			row.application.id === application.id ? { ...row, application } : row
		);
	}

	const filterStatus = (status: ApplicationStatus) =>
		(query = { ...query, status: query.status === status ? '' : status });

	onMount(load);
</script>

<svelte:head>
	<title>Applications · Job Finder</title>
</svelte:head>

<PageHeader
	title="Applications"
	subtitle="Track your job applications, monitor progress, and stay organized throughout your job search."
/>

{#if loading}
	<LoadingState label="Loading applications…" />
{:else if loadError}
	<Card><ErrorState message={loadError} onretry={load} /></Card>
{:else if rows.length === 0}
	<Card>
		<EmptyState
			icon={Briefcase}
			title="No applications yet"
			description="Open a job and choose “I applied to this job” after applying on the original site."
		>
			{#snippet action()}
				<Button href={resolve('/discover')} variant="outline">Discover jobs</Button>
			{/snippet}
		</EmptyState>
	</Card>
{:else}
	<div class="flex flex-col gap-6">
		<div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
			<StatCard label="Total applications" value={rows.length} icon={Briefcase}>
				All tracked applications
			</StatCard>
			<StatCard label="In progress" value={counts.APPLIED + counts.INTERVIEW} icon={Clock}>
				Waiting for updates
			</StatCard>
			<StatCard label="Interviews" value={counts.INTERVIEW} icon={CalendarClock}>
				Interview stages
			</StatCard>
			<StatCard label="Offers" value={counts.OFFER} icon={Trophy}>Received offers</StatCard>
		</div>

		<nav aria-label="Pipeline" class="flex flex-wrap gap-2">
			{#each PIPELINE as status (status)}
				<button
					type="button"
					aria-pressed={query.status === status}
					onclick={() => filterStatus(status)}
					class={[
						'flex items-center gap-2 rounded-control border px-3 py-2 text-sm transition-colors',
						query.status === status
							? 'border-primary bg-primary-soft text-primary-strong'
							: 'border-border bg-surface text-foreground hover:bg-subtle'
					]}
				>
					<Badge variant={APPLICATION_STATUS_VARIANTS[status]} dot>
						{APPLICATION_STATUS_LABELS[status]}
					</Badge>
					<span class="font-semibold tabular-nums">{counts[status]}</span>
				</button>
			{/each}
		</nav>

		<Card>
			<SectionHeader
				title="All applications"
				subtitle="Manage and monitor your job applications."
				class="mb-4"
			/>
			<div class="mb-4 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
				<Input
					type="search"
					label="Search applications"
					hideLabel
					placeholder="Search by job title or company…"
					bind:value={query.q}
					class="xl:col-span-2"
				/>
				<Select label="Status" hideLabel bind:value={query.status} options={STATUS_OPTIONS} />
				<Select
					label="Date applied"
					hideLabel
					value={String(query.appliedWithinDays)}
					options={DATE_OPTIONS}
					onchange={(event) => (query.appliedWithinDays = Number(event.currentTarget.value))}
				/>
				<Select
					label="Job type"
					hideLabel
					bind:value={query.employmentType}
					options={TYPE_OPTIONS}
				/>
				<Select
					label="Sort by"
					hideLabel
					bind:value={query.sort}
					options={APPLICATION_SORTS.map((sort) => ({ value: sort, label: SORT_LABELS[sort] }))}
				/>
			</div>

			{#if visible.length === 0}
				<p class="py-8 text-center text-sm text-muted">No applications match these filters.</p>
			{:else}
				<div class="relative overflow-x-auto">
					<table class="w-full text-left text-sm">
						<thead class="border-b border-border text-xs text-muted uppercase">
							<tr>
								<th scope="col" class="py-2 pr-4 font-semibold">Job position</th>
								<th scope="col" class="py-2 pr-4 font-semibold">Date applied</th>
								<th scope="col" class="py-2 pr-4 font-semibold">Status</th>
								<th scope="col" class="py-2 pr-4 font-semibold">Last updated</th>
								<th scope="col" class="py-2 font-semibold"><span class="sr-only">Actions</span></th>
							</tr>
						</thead>
						<tbody>
							{#each visible as row (row.application.id)}
								<tr class="border-b border-border last:border-0">
									<td class="py-3 pr-4">
										<p class="font-medium text-foreground">
											{row.job?.title ?? 'Job no longer available'}
										</p>
										<p class="text-secondary">{row.job?.company ?? ''}</p>
									</td>
									<td class="py-3 pr-4 whitespace-nowrap"
										>{formatDate(row.application.appliedAt)}</td
									>
									<td class="py-3 pr-4">
										<Badge variant={APPLICATION_STATUS_VARIANTS[row.application.status]}>
											{APPLICATION_STATUS_LABELS[row.application.status]}
										</Badge>
									</td>
									<td class="py-3 pr-4 whitespace-nowrap"
										>{formatDate(row.application.updatedAt)}</td
									>
									<td class="py-3 text-right">
										<Button
											variant="outline"
											size="sm"
											aria-label="Open application: {row.job?.title ?? 'job'}"
											onclick={() => open(row)}
										>
											Open
										</Button>
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{/if}
		</Card>
	</div>
{/if}

<Dialog
	bind:open={detailOpen}
	variant="panel"
	title={selected?.job?.title ?? 'Application'}
	description={selected?.job?.company}
>
	{#if selected}
		{#key selected.application.id}
			<div class="flex flex-col gap-6">
				{#if selected.job}
					<div class="flex flex-wrap gap-2">
						<Button
							href={resolve('/jobs/[id]', { id: selected.job.id })}
							variant="outline"
							size="sm"
						>
							View job details
						</Button>
						<Button
							href={selected.job.applicationUrl}
							target="_blank"
							rel="noopener noreferrer"
							variant="ghost"
							size="sm"
						>
							Original listing
							<ExternalLink size={14} aria-hidden="true" />
						</Button>
					</div>
				{/if}
				<ApplicationPanel application={selected.application} onchange={replace} />
			</div>
		{/key}
	{/if}
</Dialog>
