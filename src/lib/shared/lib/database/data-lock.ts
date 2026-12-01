/** Web Lock held by every bulk writer (collection, import) so they never interleave. */
export const DATA_LOCK_NAME = 'job-finder:data-write';

/**
 * Runs `task` holding the data lock, waiting for the current holder. Without the Web Locks API
 * (older browsers, Node tests) the task runs directly.
 */
export async function withDataLock<T>(task: () => Promise<T>): Promise<T> {
	const locks = globalThis.navigator?.locks;
	if (!locks) return task();
	return locks.request(DATA_LOCK_NAME, task);
}
