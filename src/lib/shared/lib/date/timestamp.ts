/** Current time as an ISO 8601 UTC string, the timestamp format of every persisted entity. */
export function getCurrentTimestamp(): string {
	return new Date().toISOString();
}
