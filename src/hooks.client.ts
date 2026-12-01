import type { HandleClientError } from '@sveltejs/kit/hooks';
import { getUserMessage } from '#shared/lib/errors';

/**
 * Unexpected errors while loading or rendering a page: the technical detail goes to the console
 * for debugging, the user sees only safe wording (ERROR_HANDLING.md). SvelteKit's own errors,
 * such as 404, keep their safe default message.
 */
export const handleError: HandleClientError = ({ error, kind }) => {
	if (kind !== 'unknown') return;
	console.error('[app] Unexpected error', error);
	return { message: getUserMessage(error) };
};
