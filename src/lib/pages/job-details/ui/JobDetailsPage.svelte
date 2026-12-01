<script lang="ts">
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import SearchX from '@lucide/svelte/icons/search-x';
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { candidateProfileRepository } from '#entities/candidate-profile';
	import {
		EMPLOYMENT_TYPE_LABELS,
		EXPERIENCE_LEVEL_LABELS,
		JOB_STATUS_LABELS,
		isJobExpired,
		WORK_MODE_LABELS,
		formatLocation,
		formatSalary,
		jobRepository,
		jobSourceRecordRepository,
		type Job,
		type JobSourceRecord
	} from '#entities/job';
	import { jobSourceRepository } from '#entities/job-source';
	import { MatchAnalysis, matchResultRepository, type MatchResult } from '#entities/match-result';
	import { matching } from '#features/calculate-job-match';
	import { SaveJobButton } from '#features/save-job';
	import { TrackApplication } from '#features/track-application';
	import { getUserMessage } from '#shared/lib/errors';
	import {
		Badge,
		Button,
		Card,
		EmptyState,
		ErrorState,
		LoadingState,
		SectionHeader,
		Tag
	} from '#shared/ui';

	interface Props {
		jobId: string;
	}

	let { jobId }: Props = $props();

	let loading = $state(true);
	let loadError = $state<string>();
	let job = $state<Job>();
	let records = $state<(JobSourceRecord & { sourceName: string })[]>([]);
	let match = $state<MatchResult>();
	let hasProfile = $state(false);

	const formatDate = (value: string) =>
		new Date(value).toLocaleDateString(undefined, { dateStyle: 'medium' });

	async function load() {
		loading = true;
		loadError = undefined;
		try {
			const [found, sourceRecords, sources, profile] = await Promise.all([
				jobRepository.getById(jobId),
				jobSourceRecordRepository.listByJob(jobId),
				jobSourceRepository.getAll(),
				candidateProfileRepository.getActive()
			]);
			const names = new Map(sources.map((source) => [source.id, source.name]));
			job = found;
			records = sourceRecords.map((record) => ({
				...record,
				sourceName: names.get(record.sourceId) ?? 'Unknown source'
			}));
			hasProfile = Boolean(profile);
			match = profile
				? await matchResultRepository.findByJobAndProfile(jobId, profile.id)
				: undefined;
		} catch (error) {
			console.error('[job-details] Failed to load', error);
			loadError = getUserMessage(error);
		} finally {
			loading = false;
		}
	}

	onMount(load);

	// Picks up a result calculated after the page opened, without reloading the whole page.
	$effect(() => {
		if (!matching.completedAt) return;
		candidateProfileRepository
			.getActive()
			.then((profile) =>
				profile ? matchResultRepository.findByJobAndProfile(jobId, profile.id) : undefined
			)
			.then((result) => (match = result))
			.catch((error: unknown) => console.error('[job-details] Failed to reload the match', error));
	});
</script>

<svelte:head>
	<title>{job ? `${job.title} · ${job.company}` : 'Job Details'} · Job Finder</title>
</svelte:head>

<div class="mb-4">
	<Button href={resolve('/discover')} variant="ghost" size="sm">
		<ArrowLeft size={16} aria-hidden="true" />
		Back to jobs
	</Button>
</div>

{#if loading}
	<LoadingState label="Loading job…" />
{:else if loadError}
	<Card><ErrorState message={loadError} onretry={load} /></Card>
{:else if !job}
	<Card>
		<EmptyState
			icon={SearchX}
			title="Job not found"
			description="This job may have been removed from your local data."
		/>
	</Card>
{:else}
	{@const salary = formatSalary(job.salary)}
	<div class="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] xl:items-start">
		<div class="flex flex-col gap-6">
			<Card>
				<div class="flex flex-col gap-4">
					<div class="flex flex-wrap items-start justify-between gap-3">
						<div class="flex flex-col gap-1">
							<h1 class="text-2xl font-semibold text-foreground">{job.title}</h1>
							<p class="text-secondary">{job.company}</p>
						</div>
						<div class="flex flex-wrap items-center gap-2">
							{#if isJobExpired(job)}<Badge variant="warning">Expired</Badge>{/if}
							{#if job.status !== 'NEW' && job.status !== 'SAVED'}
								<Badge variant="info">{JOB_STATUS_LABELS[job.status]}</Badge>
							{/if}
							<SaveJobButton {job} onchange={(updated) => (job = updated)} showLabel />
							<Button href={job.applicationUrl} target="_blank" rel="noopener noreferrer">
								Apply on original site
								<ExternalLink size={16} aria-hidden="true" />
							</Button>
						</div>
					</div>

					<dl class="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
						<div>
							<dt class="text-muted">Location</dt>
							<dd class="text-foreground">{formatLocation(job.location)}</dd>
						</div>
						<div>
							<dt class="text-muted">Work mode</dt>
							<dd class="text-foreground">{WORK_MODE_LABELS[job.workMode]}</dd>
						</div>
						<div>
							<dt class="text-muted">Employment type</dt>
							<dd class="text-foreground">{EMPLOYMENT_TYPE_LABELS[job.employmentType]}</dd>
						</div>
						<div>
							<dt class="text-muted">Experience</dt>
							<dd class="text-foreground">
								{job.requirements.experience ?? EXPERIENCE_LEVEL_LABELS[job.experienceLevel]}
							</dd>
						</div>
						<div>
							<dt class="text-muted">Salary</dt>
							<dd class="text-foreground">{salary ?? 'Not specified'}</dd>
						</div>
						<div>
							<dt class="text-muted">Published</dt>
							<dd class="text-foreground">
								{job.postedAt ? formatDate(job.postedAt) : 'Not specified'}
							</dd>
						</div>
					</dl>
				</div>
			</Card>

			<Card>
				<SectionHeader title="Requirements" class="mb-3" />
				{#if job.requirements.skills.length > 0}
					<h3 class="mb-2 text-sm font-medium text-foreground">Skills mentioned</h3>
					<ul aria-label="Skills mentioned" class="mb-4 flex flex-wrap gap-1.5">
						{#each job.requirements.skills as skill (skill)}
							<li>
								<Tag variant={match?.matchedSkills.includes(skill) ? 'success' : 'neutral'}>
									{skill}
								</Tag>
							</li>
						{/each}
					</ul>
				{:else}
					<p class="mb-4 text-sm text-muted">No known skills were found in this listing.</p>
				{/if}
				{#if job.requirements.qualifications.length > 0}
					<h3 class="mb-2 text-sm font-medium text-foreground">Qualifications</h3>
					<ul class="mb-4 list-disc pl-5 text-sm text-foreground">
						{#each job.requirements.qualifications as qualification (qualification)}
							<li>{qualification}</li>
						{/each}
					</ul>
				{/if}
				{#if job.requirements.education}
					<p class="text-sm">
						<span class="text-muted">Education:</span>
						{job.requirements.education}
					</p>
				{/if}
			</Card>

			<Card>
				<SectionHeader title="Description" class="mb-3" />
				<!-- Plain text only: source HTML is never rendered (CLAUDE.md §13). -->
				{#if job.descriptionText}
					<div class="text-sm leading-relaxed whitespace-pre-line text-foreground">
						{job.descriptionText}
					</div>
				{:else}
					<p class="text-sm text-muted">The source did not provide a description.</p>
				{/if}
			</Card>
		</div>

		<div class="flex flex-col gap-6">
			<Card>
				<SectionHeader title="Application" class="mb-3" />
				<TrackApplication {job} onchange={(updated) => (job = updated)} />
			</Card>

			<Card>
				<SectionHeader title="Your match" class="mb-3" />
				{#if match}
					<MatchAnalysis result={match} />
				{:else if !hasProfile}
					<p class="mb-3 text-sm text-muted">
						Add your profile to see how well you match this job.
					</p>
					<Button href={resolve('/cv')} variant="outline" size="sm">Go to My CV</Button>
				{:else}
					<p class="text-sm text-muted">The match for this job is being calculated.</p>
				{/if}
			</Card>

			<Card>
				<SectionHeader title="Sources" class="mb-3" />
				<ul aria-label="Sources" class="flex flex-col gap-3 text-sm">
					{#each records as record (record.id)}
						<li class="flex flex-col gap-1">
							<span class="font-medium text-foreground">{record.sourceName}</span>
							<span class="text-xs text-muted">Last seen {formatDate(record.lastSeenAt)}</span>
							<!-- eslint-disable svelte/no-navigation-without-resolve -- external listing URL -->
							<a
								href={record.originalUrl}
								target="_blank"
								rel="noopener noreferrer"
								class="inline-flex items-center gap-1 text-primary-strong hover:underline"
							>
								View original listing on {record.sourceName}
								<ExternalLink size={14} aria-hidden="true" />
							</a>
							<!-- eslint-enable svelte/no-navigation-without-resolve -->
						</li>
					{:else}
						<li class="text-muted">No source information.</li>
					{/each}
				</ul>
			</Card>
		</div>
	</div>
{/if}
