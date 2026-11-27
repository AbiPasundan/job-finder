/** `YYYY-MM-DD` for a date input, in the user's local calendar. */
export function toDateInput(timestamp: string): string {
	const date = new Date(timestamp);
	const pad = (value: number) => String(value).padStart(2, '0');
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** ISO timestamp (local noon, so time zones never shift the day) or `undefined` when blank. */
export function fromDateInput(value: string): string | undefined {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
	const [year, month, day] = value.split('-').map(Number);
	const date = new Date(year, month - 1, day, 12);
	return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}
