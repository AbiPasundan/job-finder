import { describe, expect, it } from 'vitest';
import {
	canonicalizeUrl,
	inferExperienceLevel,
	mapEmploymentType,
	normalizeText,
	parseLocation,
	toTimestamp
} from './normalize';

describe('normalization', () => {
	it('should collapse whitespace in titles and company names', () => {
		expect(normalizeText('  Senior\n  Developer ')).toBe('Senior Developer');
		expect(normalizeText(undefined)).toBe('');
	});

	it('should map employment types and leave unknown ones unknown', () => {
		expect(mapEmploymentType('Full-Time')).toBe('FULL_TIME');
		expect(mapEmploymentType('part time')).toBe('PART_TIME');
		expect(mapEmploymentType('Contract')).toBe('CONTRACT');
		expect(mapEmploymentType('customer support')).toBe('UNKNOWN');
		expect(mapEmploymentType(undefined)).toBe('UNKNOWN');
	});

	it('should infer seniority only from explicit title words', () => {
		expect(inferExperienceLevel('Sr. Backend Engineer')).toBe('SENIOR');
		expect(inferExperienceLevel('Staff Engineer')).toBe('LEAD');
		expect(inferExperienceLevel('Junior Designer')).toBe('JUNIOR');
		expect(inferExperienceLevel('Head of Product')).toBe('EXECUTIVE');
		expect(inferExperienceLevel('Backend Engineer')).toBe('UNKNOWN');
	});

	it('should mark worldwide only when stated and map "X Only" countries', () => {
		expect(parseLocation('Anywhere in the World')).toEqual({
			raw: 'Anywhere in the World',
			isWorldwide: true
		});
		expect(parseLocation('USA Only')).toEqual({
			raw: 'USA Only',
			country: 'United States',
			isWorldwide: false
		});
		expect(parseLocation('Remote')).toEqual({ raw: 'Remote' });
		expect(parseLocation('')).toEqual({});
	});

	it('should parse dates and Unix seconds, rejecting garbage', () => {
		expect(toTimestamp('Fri, 27 Nov 2026 13:00:39 +0000')).toBe('2026-11-27T13:00:39.000Z');
		expect(toTimestamp(0)).toBe('1970-01-01T00:00:00.000Z');
		expect(toTimestamp('not a date')).toBeUndefined();
		expect(toTimestamp(undefined)).toBeUndefined();
	});

	it('should canonicalize URLs and refuse unsafe schemes', () => {
		expect(canonicalizeUrl('http://WWW.Example.com/jobs/1/?utm_source=x&b=2&a=1#apply')).toBe(
			'https://example.com/jobs/1?a=1&b=2'
		);
		expect(canonicalizeUrl('https://remoteOK.com/remote-jobs/x')).toBe(
			'https://remoteok.com/remote-jobs/x'
		);
		expect(canonicalizeUrl('javascript:alert(1)')).toBeUndefined();
		expect(canonicalizeUrl('not a url')).toBeUndefined();
	});
});
