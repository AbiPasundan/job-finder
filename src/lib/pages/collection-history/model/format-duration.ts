/** Human duration between two timestamps: "850 ms", "12 s", "3 min 5 s". */
export function formatDuration(start: string, end: string): string {
	const ms = Math.max(0, Date.parse(end) - Date.parse(start));
	if (ms < 1000) return `${ms} ms`;
	const seconds = Math.round(ms / 1000);
	if (seconds < 60) return `${seconds} s`;
	const minutes = Math.floor(seconds / 60);
	const rest = seconds % 60;
	return rest ? `${minutes} min ${rest} s` : `${minutes} min`;
}
