<script lang="ts">
	import { Badge } from '#shared/ui';
	import {
		ELIGIBILITY_LABELS,
		ELIGIBILITY_VARIANTS,
		RECOMMENDATION_LABELS,
		RECOMMENDATION_VARIANTS
	} from '../model/match-format';
	import type { MatchResult } from '../model/match-result.schema';

	interface Props {
		result: Pick<MatchResult, 'score' | 'recommendation' | 'eligibilityStatus'>;
	}

	let { result }: Props = $props();

	// A high score must never hide an eligibility problem (MATCHING_RULES.md §20.2.3).
	const flagged = $derived(
		result.eligibilityStatus !== 'ELIGIBLE' && result.eligibilityStatus !== 'UNKNOWN'
	);
</script>

<span class="inline-flex flex-wrap items-center justify-end gap-1.5">
	{#if flagged}
		<Badge variant={ELIGIBILITY_VARIANTS[result.eligibilityStatus]}>
			{ELIGIBILITY_LABELS[result.eligibilityStatus]}
		</Badge>
	{/if}
	{#if result.score !== null && result.recommendation}
		<Badge variant={RECOMMENDATION_VARIANTS[result.recommendation]}>
			{result.score}% · {RECOMMENDATION_LABELS[result.recommendation]}
		</Badge>
	{:else}
		<Badge>Not enough data to match</Badge>
	{/if}
</span>
