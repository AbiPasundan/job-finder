import { describe, expect, it } from 'vitest';
import { formatLocation, formatRelativeDate, formatSalary, isJobExpired } from './job-format';

describe('job formatting', () => {
	it('should format salary ranges, single values and missing salaries', () => {
		expect(
			formatSalary({ min: 90000, max: 120000, currency: 'USD', period: 'YEAR', isEstimated: false })
		).toMatch(/90K.*120K\/year$/);
		expect(formatSalary({ min: 40, period: 'HOUR', isEstimated: true })).toBe(
			'40/hour (estimated)'
		);
		expect(formatSalary({ period: 'YEAR', isEstimated: false })).toBeUndefined();
		expect(formatSalary(undefined)).toBeUndefined();
	});

	it('should prefer structured location parts and say when nothing is known', () => {
		expect(formatLocation({ isWorldwide: true, raw: 'Anywhere' })).toBe('Worldwide');
		expect(formatLocation({ city: 'Berlin', country: 'Germany' })).toBe('Berlin, Germany');
		expect(formatLocation({ raw: 'US Only' })).toBe('US Only');
		expect(formatLocation({})).toBe('Location not specified');
	});

	it('should describe recent dates relatively', () => {
		const now = Date.parse('2026-11-27T12:00:00.000Z');
		expect(formatRelativeDate('2026-11-27T08:00:00.000Z', now)).toBe('Today');
		expect(formatRelativeDate('2026-11-26T08:00:00.000Z', now)).toBe('Yesterday');
		expect(formatRelativeDate('2026-11-20T12:00:00.000Z', now)).toBe('7 days ago');
	});

	it('should treat a job as expired only after its closing date', () => {
		const now = Date.parse('2026-12-01T12:00:00.000Z');
		expect(isJobExpired({ expiresAt: '2026-12-01T11:59:59.000Z' }, now)).toBe(true);
		expect(isJobExpired({ expiresAt: '2026-12-02T00:00:00.000Z' }, now)).toBe(false);
		expect(isJobExpired({}, now)).toBe(false);
	});
});
