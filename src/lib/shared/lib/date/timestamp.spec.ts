import { describe, expect, it } from 'vitest';
import { getCurrentTimestamp } from './timestamp';

describe('getCurrentTimestamp', () => {
	it('should return the current time as an ISO 8601 UTC string', () => {
		const before = Date.now();
		const timestamp = getCurrentTimestamp();
		const after = Date.now();

		expect(timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
		expect(Date.parse(timestamp)).toBeGreaterThanOrEqual(before);
		expect(Date.parse(timestamp)).toBeLessThanOrEqual(after);
	});
});
