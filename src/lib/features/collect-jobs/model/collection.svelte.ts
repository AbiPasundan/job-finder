import type { CollectionRun } from '#entities/collection-run';
import type { JobSource } from '#entities/job-source';
import { getUserMessage } from '#shared/lib/errors';
import { collectJobs, type SourceProgress } from '../lib/collection-manager';

/** App-wide state of job collection, shared by the scheduler and the collection panel. */
class CollectionState {
	running = $state(false);
	progress = $state<{ id: string; name: string; state: SourceProgress }[]>([]);
	lastRun = $state<CollectionRun>();
	error = $state<string>();
	#controller?: AbortController;

	/** Starts a run; resolves with it, or `undefined` when it could not start or failed. */
	async start(sourceIds?: string[]): Promise<CollectionRun | undefined> {
		if (this.running) return undefined;
		this.running = true;
		this.error = undefined;
		this.progress = [];
		this.#controller = new AbortController();
		try {
			this.lastRun = await collectJobs({
				signal: this.#controller.signal,
				sourceIds,
				onprogress: (source: JobSource, state) => {
					const entry = { id: source.id, name: source.name, state };
					const index = this.progress.findIndex((item) => item.id === source.id);
					if (index === -1) this.progress.push(entry);
					else this.progress[index] = entry;
				}
			});
			return this.lastRun;
		} catch (error) {
			console.error('[collect-jobs] Collection could not run', error);
			this.error = getUserMessage(error);
			return undefined;
		} finally {
			this.running = false;
			this.#controller = undefined;
		}
	}

	cancel(): void {
		this.#controller?.abort();
	}
}

export const collection = new CollectionState();
