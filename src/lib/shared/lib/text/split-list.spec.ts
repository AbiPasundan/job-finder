import { describe, expect, it } from 'vitest';
import { splitList } from './index';

describe('splitList', () => {
	it('should trim, drop blanks and case-insensitive duplicates, keeping the first spelling', () => {
		expect(splitList(' React , react,, Vue ,')).toEqual(['React', 'Vue']);
		expect(splitList('')).toEqual([]);
	});
});
