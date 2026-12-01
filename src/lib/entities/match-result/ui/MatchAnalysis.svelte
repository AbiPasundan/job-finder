<script lang="ts">
	import { Badge, Tag } from '#shared/ui';
	import {
		CATEGORY_LABELS,
		CONFIDENCE_LABELS,
		ELIGIBILITY_LABELS,
		ELIGIBILITY_VARIANTS,
		RECOMMENDATION_LABELS
	} from '../model/match-format';
	import { MATCH_CATEGORIES, type MatchResult } from '../model/match-result.schema';

	interface Props {
		result: MatchResult;
	}

	let { result }: Props = $props();
</script>

<div class="flex flex-col gap-4 text-sm">
	<div class="flex flex-col gap-1">
		{#if result.score !== null && result.recommendation}
			<p class="text-3xl font-semibold text-foreground">{result.score}%</p>
			<p class="font-medium text-foreground">{RECOMMENDATION_LABELS[result.recommendation]}</p>
		{:else}
			<p class="font-medium text-foreground">Not enough information to calculate a score.</p>
		{/if}
		<p class="text-muted">
			{CONFIDENCE_LABELS[result.confidence.level]} ({result.confidence.score}% of the criteria could
			be evaluated)
		</p>
	</div>

	<div>
		<Badge variant={ELIGIBILITY_VARIANTS[result.eligibilityStatus]} dot>
			{ELIGIBILITY_LABELS[result.eligibilityStatus]}
		</Badge>
	</div>

	{#if result.exclusionReasons.length > 0}
		<div
			role="note"
			class="rounded-control border border-danger-line bg-danger-soft p-3 text-danger"
		>
			<p class="mb-1 font-medium">Excluded from best matches</p>
			<ul class="list-disc pl-5">
				{#each result.exclusionReasons as reason (reason)}<li>{reason}</li>{/each}
			</ul>
		</div>
	{/if}

	<dl aria-label="Category scores" class="flex flex-col gap-1.5">
		{#each MATCH_CATEGORIES as category (category)}
			{@const score = result.categoryScores[category]}
			<div class="flex items-center justify-between gap-3">
				<dt class="text-secondary">{CATEGORY_LABELS[category]}</dt>
				<dd class={score === null ? 'text-muted' : 'font-medium text-foreground'}>
					{score === null ? 'Unknown' : `${score}%`}
				</dd>
			</div>
		{/each}
	</dl>

	{#if result.matchedSkills.length > 0}
		<div>
			<h3 class="mb-2 font-medium text-foreground">Matched skills</h3>
			<ul aria-label="Matched skills" class="flex flex-wrap gap-1.5">
				{#each result.matchedSkills as skill (skill)}<li>
						<Tag variant="success">{skill}</Tag>
					</li>{/each}
			</ul>
		</div>
	{/if}
	{#if result.missingSkills.length > 0}
		<div>
			<!-- "Not found in CV" is not the same as "confirmed missing" (JOB_FINDER_APP_FLOW.md). -->
			<h3 class="mb-2 font-medium text-foreground">Not found in your CV</h3>
			<ul aria-label="Skills not found in your CV" class="flex flex-wrap gap-1.5">
				{#each result.missingSkills as skill (skill)}<li><Tag>{skill}</Tag></li>{/each}
			</ul>
		</div>
	{/if}

	{#each [{ title: 'Why it fits', items: result.positiveReasons, tone: 'text-foreground' }, { title: 'What does not fit', items: result.negativeReasons, tone: 'text-foreground' }, { title: 'Uncertain information', items: result.warnings, tone: 'text-warning' }] as section (section.title)}
		{#if section.items.length > 0}
			<div>
				<h3 class="mb-1 font-medium text-foreground">{section.title}</h3>
				<ul class={['list-disc pl-5', section.tone]}>
					{#each section.items as item (item)}<li>{item}</li>{/each}
				</ul>
			</div>
		{/if}
	{/each}

	<p class="text-xs text-muted">
		The score shows how well the available information fits, not the chance of being hired.
	</p>
</div>
