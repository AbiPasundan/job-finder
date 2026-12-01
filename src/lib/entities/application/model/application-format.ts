import type { BadgeVariant } from '#shared/ui';
import type { ApplicationStatus } from '#shared/types';
import type { ApplicationEvent } from './application.schema';

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
	APPLIED: 'Applied',
	INTERVIEW: 'Interview',
	OFFER: 'Offer',
	REJECTED: 'Rejected',
	WITHDRAWN: 'Withdrawn'
};

export const APPLICATION_STATUS_VARIANTS: Record<ApplicationStatus, BadgeVariant> = {
	APPLIED: 'neutral',
	INTERVIEW: 'info',
	OFFER: 'success',
	REJECTED: 'destructive',
	WITHDRAWN: 'neutral'
};

export const APPLICATION_EVENT_LABELS: Record<ApplicationEvent['type'], string> = {
	APPLIED: 'Applied',
	INTERVIEW: 'Moved to interview',
	OFFER: 'Received an offer',
	REJECTED: 'Rejected',
	WITHDRAWN: 'Withdrew the application',
	NOTE: 'Note'
};
