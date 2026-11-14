export type ToastVariant = 'success' | 'error' | 'info';

export interface ToastMessage {
	id: number;
	variant: ToastVariant;
	message: string;
}

const DISMISS_AFTER_MS: Record<ToastVariant, number> = { success: 5000, info: 5000, error: 8000 };

let nextId = 0;

/** Visible toasts, rendered by `ToastContainer` in the application layout. */
export const toasts = $state<ToastMessage[]>([]);

export function dismissToast(id: number): void {
	const index = toasts.findIndex((item) => item.id === id);
	if (index !== -1) toasts.splice(index, 1);
}

function show(variant: ToastVariant, message: string): void {
	// The same message is not stacked twice (ERROR_HANDLING.md §14).
	if (toasts.some((item) => item.variant === variant && item.message === message)) return;

	const id = ++nextId;
	toasts.push({ id, variant, message });
	setTimeout(() => dismissToast(id), DISMISS_AFTER_MS[variant]);
}

export const toast = {
	success: (message: string) => show('success', message),
	error: (message: string) => show('error', message),
	info: (message: string) => show('info', message)
};
