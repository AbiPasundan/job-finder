import { describe, expect, it } from 'vitest';
import {
	baseEntitySchema,
	httpUrlSchema,
	partialDateSchema,
	salaryRangeSchema,
	timestampSchema
} from './common.schema';

describe('baseEntitySchema', () => {
	it('should accept a UUID identifier with ISO 8601 UTC timestamps', () => {
		const entity = {
			id: '2f1c0f0e-6f0a-4c59-9d43-0d4b3c1a2e10',
			createdAt: '2026-11-10T08:00:00.000Z',
			updatedAt: '2026-11-10T08:00:00.000Z'
		};

		expect(baseEntitySchema.safeParse(entity).success).toBe(true);
	});

	it('should reject an identifier that is not a UUID', () => {
		const entity = {
			id: '42',
			createdAt: '2026-11-10T08:00:00.000Z',
			updatedAt: '2026-11-10T08:00:00.000Z'
		};

		expect(baseEntitySchema.safeParse(entity).success).toBe(false);
	});
});

describe('timestampSchema', () => {
	it('should reject timestamps that are not UTC', () => {
		expect(timestampSchema.safeParse('2026-11-10T08:00:00+07:00').success).toBe(false);
		expect(timestampSchema.safeParse('2026-11-10').success).toBe(false);
	});
});

describe('httpUrlSchema', () => {
	it('should accept http and https URLs', () => {
		expect(httpUrlSchema.safeParse('https://remoteok.com/remote-jobs/123').success).toBe(true);
		expect(httpUrlSchema.safeParse('http://example.com').success).toBe(true);
	});

	it('should reject script and other non-web schemes', () => {
		expect(httpUrlSchema.safeParse('javascript:alert(1)').success).toBe(false);
		expect(httpUrlSchema.safeParse('data:text/html,<script>1</script>').success).toBe(false);
		expect(httpUrlSchema.safeParse('not a url').success).toBe(false);
	});
});

describe('partialDateSchema', () => {
	it('should accept year, year-month and full dates', () => {
		expect(partialDateSchema.safeParse('2024').success).toBe(true);
		expect(partialDateSchema.safeParse('2024-03').success).toBe(true);
		expect(partialDateSchema.safeParse('2024-03-15').success).toBe(true);
	});

	it('should reject free text and impossible months', () => {
		expect(partialDateSchema.safeParse('March 2024').success).toBe(false);
		expect(partialDateSchema.safeParse('2024-13').success).toBe(false);
	});
});

describe('salaryRangeSchema', () => {
	it('should accept a range with only a minimum', () => {
		expect(
			salaryRangeSchema.safeParse({ min: 1000, currency: 'USD', period: 'MONTH' }).success
		).toBe(true);
	});

	it('should reject a minimum above the maximum', () => {
		expect(salaryRangeSchema.safeParse({ min: 3000, max: 2000, period: 'MONTH' }).success).toBe(
			false
		);
	});

	it('should reject negative amounts', () => {
		expect(salaryRangeSchema.safeParse({ min: -1, period: 'MONTH' }).success).toBe(false);
	});
});
