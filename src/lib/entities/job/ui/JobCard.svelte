<script lang="ts">
	import Building2 from '@lucide/svelte/icons/building-2';
	import MapPin from '@lucide/svelte/icons/map-pin';
	import type { Snippet } from 'svelte';
	import { Badge, Tag } from '#shared/ui';
	import {
		EMPLOYMENT_TYPE_LABELS,
		JOB_STATUS_LABELS,
		WORK_MODE_LABELS,
		formatLocation,
		formatRelativeDate,
		formatSalary,
		getPublishedAt
	} from '../model/job-format';
	import type { Job } from '../model/job.schema';

	interface Props {
		job: Job;
		/** Resolved link to the job details. */
		href: string;
		/** Names of the sources that listed the job. */
		sourceNames: string[];
		/** Match score 0–100, only when a match result exists. */
		score?: number;
		/** Actions such as saving, rendered at the top right. */
		actions?: Snippet;
	}

	let { job, href, sourceNames, score, actions }: Props = $props();

	const salary = $derived(formatSalary(job.salary));
	const MAX_SKILLS = 5;
</script>

<article
	aria-labelledby="job-{job.id}"
	class="relative flex flex-col gap-3 rounded-card border border-border bg-surface p-5 transition-colors hover:border-accent-line"
>
	<div class="flex items-start justify-between gap-3">
		<div class="flex min-w-0 flex-col gap-1">
			<h3 id="job-{job.id}" class="text-base font-semibold text-foreground">
				<!-- The stretched link makes the whole card clickable while actions stay separate. -->
				<!-- eslint-disable svelte/no-navigation-without-resolve -- callers pass a resolved href -->
				<a
					{href}
					class="after:absolute after:inset-0 after:rounded-card focus-visible:outline-none"
				>
					{job.title}
				</a>
				<!-- eslint-enable svelte/no-navigation-without-resolve -->
			</h3>
			<p class="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-secondary">
				<span class="inline-flex items-center gap-1">
					<Building2 size={14} aria-hidden="true" />{job.company}
				</span>
				<span class="inline-flex items-center gap-1">
					<MapPin size={14} aria-hidden="true" />{formatLocation(job.location)}
				</span>
			</p>
		</div>
		<div class="relative z-10 flex shrink-0 items-center gap-2">
			{#if score !== undefined}
				<Badge variant={score >= 70 ? 'success' : score >= 50 ? 'info' : 'neutral'}>
					{Math.round(score)}% match
				</Badge>
			{/if}
			{@render actions?.()}
		</div>
	</div>

	<div class="flex flex-wrap gap-2">
		<Badge>{WORK_MODE_LABELS[job.workMode]}</Badge>
		<Badge>{EMPLOYMENT_TYPE_LABELS[job.employmentType]}</Badge>
		{#if salary}<Badge variant="primary">{salary}</Badge>{/if}
		{#if job.status !== 'NEW'}<Badge variant="info">{JOB_STATUS_LABELS[job.status]}</Badge>{/if}
	</div>

	{#if job.requirements.skills.length > 0}
		<ul aria-label="Skills" class="flex flex-wrap gap-1.5">
			{#each job.requirements.skills.slice(0, MAX_SKILLS) as skill (skill)}
				<li><Tag>{skill}</Tag></li>
			{/each}
			{#if job.requirements.skills.length > MAX_SKILLS}
				<li class="self-center text-xs text-muted">
					+{job.requirements.skills.length - MAX_SKILLS} more
				</li>
			{/if}
		</ul>
	{/if}

	<p class="text-xs text-muted">
		{sourceNames.join(' · ') || 'Unknown source'} · {formatRelativeDate(getPublishedAt(job))}
	</p>
</article>
