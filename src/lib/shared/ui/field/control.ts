/** Classes shared by text-like form controls so inputs, textareas and selects look identical. */
export const CONTROL_CLASSES =
	'w-full rounded-control border-border bg-surface text-sm text-foreground placeholder:text-muted focus:border-primary focus:ring-1 focus:ring-primary disabled:cursor-not-allowed disabled:bg-subtle disabled:text-muted aria-invalid:border-destructive';

export function describedBy(id: string, error?: string, hint?: string): string | undefined {
	if (error) return `${id}-error`;
	if (hint) return `${id}-hint`;
	return undefined;
}
