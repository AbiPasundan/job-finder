<script lang="ts">
	import Bookmark from '@lucide/svelte/icons/bookmark';
	import Briefcase from '@lucide/svelte/icons/briefcase';
	import CalendarClock from '@lucide/svelte/icons/calendar-clock';
	import Layers from '@lucide/svelte/icons/layers';
	import Rocket from '@lucide/svelte/icons/rocket';
	import Sparkles from '@lucide/svelte/icons/sparkles';
	import { untrack } from 'svelte';
	import { resolve } from '$app/paths';
	import { APPLICATION_EVENT_LABELS } from '#entities/application';
	import { formatRelativeDate, getPublishedAt } from '#entities/job';
	import { SOURCE_CATALOG } from '#entities/job-source';
	import { MatchBadge } from '#entities/match-result';
	import { matching } from '#features/calculate-job-match';
	import { collection } from '#features/collect-jobs';
	import { getUserMessage } from '#shared/lib/errors';
	import {
		Badge,
		Button,
		Card,
		EmptyState,
		ErrorState,
		LoadingState,
		PageHeader,
		SectionHeader,
		StatCard
	} from '#shared/ui';
	import { NEW_JOB_DAYS, loadDashboard, type DashboardData } from '../model/load-dashboard';

	let data = $state<DashboardData>();
	let loadError = $state<string>();

	const SOURCE_STATUS = {
		ACTIVE: { label: 'Active', variant: 'success' },
		PAUSED: { label: 'Paused', variant: 'neutral' },
		UNAVAILABLE: { label: 'Unavailable', variant: 'warning' },
		ERROR: { label: 'Error', variant: 'destructive' }
	} as const;
	const RUN_STATUS = {
		RUNNING: 'Running',
		COMPLETED: 'Completed',
		PARTIAL: 'Partially completed',
		FAILED: 'Failed',
		CANCELLED: 'Cancelled'
	} as const;

	const formatDateTime = (value: string) =>
		new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

	async function load() {
		loadError = undefined;
		try {
			data = await loadDashboard();
		} catch (error) {
			console.error('[dashboard] Failed to load', error);
			loadError = getUserMessage(error);
		}
	}

	// Refreshes after every collection run and match recalculation, and on first render.
	$effect(() => {
		void collection.lastRun?.completedAt;
		void matching.completedAt;
		untrack(load);
	});
</script>

<svelte:head>
	<title>Dashboard · Job Finder</title>
</svelte:head>

<PageHeader title="Dashboard" subtitle="Overview of your job search activity." />

{#if loadError}
	<Card><ErrorState message={loadError} onretry={load} /></Card>
{:else if !data}
	<LoadingState label="Loading your overview…" />
{:else if data.totalJobs === 0 && !data.hasProfile}
	<Card>
		<EmptyState
			icon={Rocket}
			title="Let's get your job search started"
			description="Upload your CV so jobs can be matched to you, and check which sources collect jobs."
		>
			{#snippet action()}
				<div class="flex flex-wrap justify-center gap-2">
					<Button href={resolve('/cv')}>Upload your CV</Button>
					<Button href={resolve('/sources')} variant="outline">Review sources</Button>
				</div>
			{/snippet}
		</EmptyState>
	</Card>
{:else}
	<div class="flex flex-col gap-6">
		<div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
			<StatCard label="Total jobs" value={data.totalJobs} icon={Layers}>
				{data.newJobs} new in the last {NEW_JOB_DAYS} days
			</StatCard>
			<StatCard label="Recommended" value={data.recommendationCount} icon={Sparkles}>
				{data.hasProfile ? 'Good matches for your profile' : 'Add your profile to get matches'}
			</StatCard>
			<StatCard label="Saved jobs" value={data.savedJobs} icon={Bookmark}>
				Bookmarked for later
			</StatCard>
			<StatCard label="Applications" value={data.activeApplications} icon={Briefcase}>
				Applied, interviewing or offered
			</StatCard>
			<StatCard label="Interviews" value={data.interviews} icon={CalendarClock}>
				In the interview stage
			</StatCard>
		</div>

		<div class="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
			<div class="flex flex-col gap-6">
				<Card>
					<div class="mb-4 flex items-start justify-between gap-3">
						<SectionHeader title="Top matches" subtitle="Your best-matching open jobs." />
						{#if data.recommendationCount > 0}
							<Button href={resolve('/discover?sort=match')} variant="ghost" size="sm">
								View all
							</Button>
						{/if}
					</div>
					{#if data.recommendations.length > 0}
						<ul aria-label="Top matches" class="flex flex-col divide-y divide-border">
							{#each data.recommendations as { job, match } (job.id)}
								<li class="flex items-center justify-between gap-3 py-3">
									<div class="min-w-0">
										<a
											href={resolve('/jobs/[id]', { id: job.id })}
											class="font-medium text-foreground hover:underline">{job.title}</a
										>
										<p class="truncate text-sm text-secondary">{job.company}</p>
									</div>
									<MatchBadge result={match} />
								</li>
							{/each}
						</ul>
					{:else if !data.hasProfile}
						<p class="text-sm text-muted">
							<a
								href={resolve('/cv')}
								class="text-primary-strong underline underline-offset-2 hover:no-underline"
								>Add your profile</a
							>
							to see which jobs match you.
						</p>
					{:else}
						<p class="text-sm text-muted">
							No job matches well enough yet. New collections and a more complete profile can change
							that.
						</p>
					{/if}
				</Card>

				<Card>
					<div class="mb-4 flex items-start justify-between gap-3">
						<SectionHeader title="Recent jobs" subtitle="Newest collected listings." />
						<Button href={resolve('/discover?sort=collected')} variant="ghost" size="sm">
							View all
						</Button>
					</div>
					{#if data.recentJobs.length > 0}
						<ul aria-label="Recent jobs" class="flex flex-col divide-y divide-border">
							{#each data.recentJobs as job (job.id)}
								<li class="flex items-center justify-between gap-3 py-3">
									<div class="min-w-0">
										<a
											href={resolve('/jobs/[id]', { id: job.id })}
											class="font-medium text-foreground hover:underline">{job.title}</a
										>
										<p class="truncate text-sm text-secondary">{job.company}</p>
									</div>
									<span class="shrink-0 text-xs text-muted">
										{formatRelativeDate(getPublishedAt(job))}
									</span>
								</li>
							{/each}
						</ul>
					{:else}
						<p class="text-sm text-muted">No jobs collected yet.</p>
					{/if}
				</Card>
			</div>

			<div class="flex flex-col gap-6">
				<Card>
					<div class="mb-4 flex items-start justify-between gap-3">
						<SectionHeader title="Application activity" />
						<Button href={resolve('/applications')} variant="ghost" size="sm">View all</Button>
					</div>
					{#if data.recentActivity.length > 0}
						<ul aria-label="Application activity" class="flex flex-col gap-3 text-sm">
							{#each data.recentActivity as { event, job } (event.id)}
								<li>
									<p class="text-foreground">
										{APPLICATION_EVENT_LABELS[event.type]}{job ? ` · ${job.title}` : ''}
									</p>
									<p class="text-xs text-muted">
										{job?.company ? `${job.company} · ` : ''}{formatRelativeDate(event.date)}
									</p>
								</li>
							{/each}
						</ul>
					{:else}
						<p class="text-sm text-muted">No applications tracked yet.</p>
					{/if}
				</Card>

				<Card>
					<div class="mb-4 flex items-start justify-between gap-3">
						<SectionHeader title="Sources" />
						<Button href={resolve('/sources/history')} variant="ghost" size="sm">History</Button>
					</div>
					{#if data.lastRun}
						<p class="mb-3 text-sm text-secondary">
							Last collection: {RUN_STATUS[data.lastRun.status]} · {formatDateTime(
								data.lastRun.startedAt
							)}
						</p>
					{:else}
						<p class="mb-3 text-sm text-muted">No collection has run yet.</p>
					{/if}
					<ul aria-label="Source status" class="flex flex-col gap-2 text-sm">
						{#each data.sources.filter((source) => SOURCE_CATALOG[source.slug].isSupported) as source (source.id)}
							<li class="flex flex-col gap-0.5">
								<div class="flex items-center justify-between gap-3">
									<span class="text-foreground">{source.name}</span>
									<Badge variant={SOURCE_STATUS[source.status].variant} dot>
										{SOURCE_STATUS[source.status].label}
									</Badge>
								</div>
								{#if source.status === 'ERROR' && source.lastError}
									<p class="text-xs text-destructive">{source.lastError}</p>
								{/if}
							</li>
						{/each}
					</ul>
					<p class="mt-3 text-xs text-muted">
						{data.sources.filter((source) => !SOURCE_CATALOG[source.slug].isSupported).length}
						platforms have no permitted automatic collection.
						<a
							href={resolve('/sources')}
							class="text-primary-strong underline underline-offset-2 hover:no-underline"
							>Manage sources</a
						>
					</p>
				</Card>
			</div>
		</div>
	</div>
{/if}
