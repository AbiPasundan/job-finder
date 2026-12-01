import { describe, expect, it } from 'vitest';
import { createId } from './create-id';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('createId', () => {
	it('should return a UUID', () => {
		expect(createId()).toMatch(UUID_PATTERN);
	});

	it('should return a different identifier on every call', () => {
		const ids = new Set(Array.from({ length: 50 }, () => createId()));

		expect(ids.size).toBe(50);
	});
});
