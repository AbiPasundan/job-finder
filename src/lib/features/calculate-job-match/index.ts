export { recalculateMatches, type RecalculationSummary } from './lib/recalculate-matches';
export { calculateMatch, classifyMatch, type MatchOutcome } from './model/calculate-match';
export { MATCHING_VERSION } from './model/matching-config';
export { matching } from './model/matching.svelte';
export {
	DEFAULT_RECOMMENDATION_SCORE,
	selectRecommendations,
	type RecommendableJob
} from './model/recommendations';
