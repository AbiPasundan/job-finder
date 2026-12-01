import { describe, expect, it } from 'vitest';
import { formatDuration } from './format-duration';

describe('formatDuration', () => {
	const at = (ms: number) => new Date(Date.UTC(2026, 10, 27) + ms).toISOString();

	it('should format milliseconds, seconds and minutes', () => {
		expect(formatDuration(at(0), at(850))).toBe('850 ms');
		expect(formatDuration(at(0), at(12_400))).toBe('12 s');
		expect(formatDuration(at(0), at(185_000))).toBe('3 min 5 s');
		expect(formatDuration(at(0), at(120_000))).toBe('2 min');
		expect(formatDuration(at(5), at(0))).toBe('0 ms');
	});
});
