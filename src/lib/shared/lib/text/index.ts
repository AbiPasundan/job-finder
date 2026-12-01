/** Splits comma-separated text into trimmed entries, dropping blanks and case-insensitive duplicates. */
export function splitList(text: string): string[] {
	const seen = new Set<string>();
	return text
		.split(',')
		.map((term) => term.trim())
		.filter((term) => {
			const key = term.toLowerCase();
			if (!term || seen.has(key)) return false;
			seen.add(key);
			return true;
		});
}
