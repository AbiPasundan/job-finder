import { collectionRunRepository } from '#entities/collection-run';
import { jobSourceRepository } from '#entities/job-source';
import { isCollectable, isSourceDue } from '../lib/collection-manager';
import { collection } from './collection.svelte';
import { collectionSettings } from './collection-settings';

const TICK_MS = 60_000;

/**
 * True when the last run started at least one interval ago, or there was none, unless every
 * enabled source is still inside its own minimum interval.
 */
export async function isCollectionDue(now = Date.now()): Promise<boolean> {
	const { intervalMinutes } = collectionSettings.read();
	const [last] = await collectionRunRepository.listRecent(1);
	if (last && Date.parse(last.startedAt) + intervalMinutes * 60_000 > now) return false;
	const enabled = (await jobSourceRepository.getAll()).filter(isCollectable);
	return enabled.length === 0 || enabled.some((source) => isSourceDue(source, now));
}

/**
 * Browser-based scheduling (COLLECTION_STRATEGY.md §6.3). A browser does not keep a closed or
 * sleeping tab running, so the schedule is checked at startup, when the tab becomes visible,
 * gains focus or comes back online, and once a minute while visible. Hidden or offline tabs do
 * no work. Returns a function that stops the scheduler.
 */
export function startCollectionScheduler(): () => void {
	async function check() {
		if (!collectionSettings.read().autoCollect || collection.running) return;
		if (document.visibilityState !== 'visible' || !navigator.onLine) return;
		try {
			if (await isCollectionDue()) await collection.start();
		} catch (error) {
			console.error('[collect-jobs] Scheduled collection check failed', error);
		}
	}

	const onVisibility = () => void check();
	document.addEventListener('visibilitychange', onVisibility);
	window.addEventListener('focus', onVisibility);
	window.addEventListener('online', onVisibility);
	const timer = setInterval(onVisibility, TICK_MS);
	void check();

	return () => {
		document.removeEventListener('visibilitychange', onVisibility);
		window.removeEventListener('focus', onVisibility);
		window.removeEventListener('online', onVisibility);
		clearInterval(timer);
	};
}
