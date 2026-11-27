<script lang="ts">
	import Bookmark from '@lucide/svelte/icons/bookmark';
	import BookmarkCheck from '@lucide/svelte/icons/bookmark-check';
	import type { Job } from '#entities/job';
	import { getUserMessage } from '#shared/lib/errors';
	import { Button, toast } from '#shared/ui';
	import { canToggleSaved, toggleSaved } from '../model/save-job';

	interface Props {
		job: Job;
		onchange: (job: Job) => void;
		/** Shows the label next to the icon. */
		showLabel?: boolean;
	}

	let { job, onchange, showLabel = false }: Props = $props();

	let busy = $state(false);
	const saved = $derived(job.status === 'SAVED');
	const label = $derived(saved ? 'Saved' : 'Save');

	async function toggle() {
		busy = true;
		try {
			const updated = await toggleSaved(job);
			onchange(updated);
			toast.success(updated.status === 'SAVED' ? 'Job saved.' : 'Job removed from saved jobs.');
		} catch (error) {
			console.error('[save-job] Failed', error);
			toast.error(getUserMessage(error));
		} finally {
			busy = false;
		}
	}
</script>

{#if canToggleSaved(job)}
	<Button
		variant={saved ? 'secondary' : showLabel ? 'outline' : 'ghost'}
		size="sm"
		loading={busy}
		aria-pressed={saved}
		aria-label={showLabel ? undefined : `${label}: ${job.title}`}
		onclick={toggle}
	>
		{#if saved}<BookmarkCheck size={16} aria-hidden="true" />{:else}<Bookmark
				size={16}
				aria-hidden="true"
			/>{/if}
		{#if showLabel}{label}{/if}
	</Button>
{/if}
