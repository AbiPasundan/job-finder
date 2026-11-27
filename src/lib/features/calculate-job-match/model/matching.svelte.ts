import { getUserMessage } from '#shared/lib/errors';
import { recalculateMatches } from '../lib/recalculate-matches';

/** App-wide matching state. Pages read `completedAt` to reload scores after a recalculation. */
class MatchingState {
	running = $state(false);
	completedAt = $state<string>();
	error = $state<string>();
	#pending = false;

	/**
	 * Recalculates stale results. Calls made while a run is active are merged into one follow-up
	 * run, so a burst of changes never starts overlapping recalculations.
	 */
	async refresh(): Promise<void> {
		if (this.running) {
			this.#pending = true;
			return;
		}
		this.running = true;
		try {
			do {
				this.#pending = false;
				await recalculateMatches();
			} while (this.#pending);
			this.error = undefined;
			this.completedAt = new Date().toISOString();
		} catch (error) {
			console.error('[calculate-job-match] Recalculation failed', error);
			this.error = getUserMessage(error);
		} finally {
			this.running = false;
		}
	}
}

export const matching = new MatchingState();
