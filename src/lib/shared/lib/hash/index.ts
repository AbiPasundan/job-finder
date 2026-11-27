/** Short stable fingerprint (FNV-1a over JSON) used to detect changed data; not cryptographic. */
export function hashContent(value: unknown): string {
	let hash = 0x811c9dc5;
	for (const char of JSON.stringify(value) ?? '') {
		hash ^= char.codePointAt(0)!;
		hash = Math.imul(hash, 0x01000193);
	}
	return (hash >>> 0).toString(16).padStart(8, '0');
}
