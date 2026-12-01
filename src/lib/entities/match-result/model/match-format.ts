import type { BadgeVariant } from '#shared/ui';
import type {
	ConfidenceLevel,
	EligibilityStatus,
	MatchCategory,
	MatchRecommendation
} from './match-result.schema';

export const RECOMMENDATION_LABELS: Record<MatchRecommendation, string> = {
	EXCELLENT_MATCH: 'Excellent match',
	GOOD_MATCH: 'Good match',
	POTENTIAL_MATCH: 'Potential match',
	LOW_MATCH: 'Low match'
};

export const RECOMMENDATION_VARIANTS: Record<MatchRecommendation, BadgeVariant> = {
	EXCELLENT_MATCH: 'success',
	GOOD_MATCH: 'success',
	POTENTIAL_MATCH: 'info',
	LOW_MATCH: 'neutral'
};

/** UNKNOWN is shown as such, never as eligible (MATCHING_RULES.md §6.3). */
export const ELIGIBILITY_LABELS: Record<EligibilityStatus, string> = {
	ELIGIBLE: 'Eligible',
	NOT_ELIGIBLE: 'Not eligible',
	UNKNOWN: 'Eligibility unknown',
	REQUIRES_SPONSORSHIP: 'Requires visa sponsorship',
	REQUIRES_RELOCATION: 'Requires relocation'
};

export const ELIGIBILITY_VARIANTS: Record<EligibilityStatus, BadgeVariant> = {
	ELIGIBLE: 'success',
	NOT_ELIGIBLE: 'destructive',
	UNKNOWN: 'neutral',
	REQUIRES_SPONSORSHIP: 'warning',
	REQUIRES_RELOCATION: 'warning'
};

export const CATEGORY_LABELS: Record<MatchCategory, string> = {
	skills: 'Skills',
	experience: 'Experience',
	location: 'Location',
	employmentType: 'Employment type',
	salary: 'Salary'
};

export const CONFIDENCE_LABELS: Record<ConfidenceLevel, string> = {
	HIGH: 'High confidence',
	MEDIUM: 'Medium confidence',
	LOW: 'Low confidence'
};
