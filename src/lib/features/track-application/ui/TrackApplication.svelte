<script lang="ts">
	import { onMount } from 'svelte';
	import { applicationRepository, type Application } from '#entities/application';
	import { JOB_STATUS_LABELS, jobRepository, type Job } from '#entities/job';
	import { getUserMessage } from '#shared/lib/errors';
	import { Button, Dialog, Input, LoadingState, Select, Textarea, toast } from '#shared/ui';
	import { fromDateInput, toDateInput } from '../model/date-input';
	import {
		PRE_APPLICATION_STATUSES,
		recordApplication,
		setJobStatus,
		type PreApplicationStatus
	} from '../model/track-application';
	import ApplicationPanel from './ApplicationPanel.svelte';

	interface Props {
		job: Job;
		/** Called with the updated job whenever its status changes. */
		onchange: (job: Job) => void;
	}

	let { job, onchange }: Props = $props();

	let loading = $state(true);
	let application = $state<Application>();
	let dialogOpen = $state(false);
	let appliedOn = $state(toDateInput(new Date().toISOString()));
	let notes = $state('');
	let busy = $state(false);

	const STATUS_OPTIONS = PRE_APPLICATION_STATUSES.map((status) => ({
		value: status,
		label: JOB_STATUS_LABELS[status]
	}));
	const preStatus = $derived(
		(PRE_APPLICATION_STATUSES as readonly string[]).includes(job.status)
			? (job.status as PreApplicationStatus)
			: 'NEW'
	);

	async function refreshJob() {
		const fresh = await jobRepository.getById(job.id);
		if (fresh) onchange(fresh);
	}

	async function changeStatus(status: PreApplicationStatus) {
		try {
			onchange(await setJobStatus(job, status));
			toast.success(`Marked as ${JOB_STATUS_LABELS[status].toLowerCase()}.`);
		} catch (error) {
			console.error('[track-application] Status change failed', error);
			toast.error(getUserMessage(error));
		}
	}

	async function confirmApplied(event: SubmitEvent) {
		event.preventDefault();
		busy = true;
		try {
			application = await recordApplication(job, {
				appliedAt: fromDateInput(appliedOn) ?? new Date().toISOString(),
				notes
			});
			dialogOpen = false;
			await refreshJob();
			toast.success('Application tracked.');
		} catch (error) {
			console.error('[track-application] Recording failed', error);
			toast.error(getUserMessage(error));
		} finally {
			busy = false;
		}
	}

	async function handleApplicationChange(updated: Application) {
		application = updated;
		await refreshJob().catch((error: unknown) => toast.error(getUserMessage(error)));
	}

	onMount(() => {
		applicationRepository
			.findByJob(job.id)
			.then((found) => (application = found))
			.catch((error: unknown) => toast.error(getUserMessage(error)))
			.finally(() => (loading = false));
	});
</script>

{#if loading}
	<LoadingState label="Loading application…" />
{:else if application}
	<ApplicationPanel {application} onchange={handleApplicationChange} />
{:else}
	<div class="flex flex-col gap-4 text-sm">
		<Select
			label="Status"
			value={preStatus}
			options={STATUS_OPTIONS}
			onchange={(event) => changeStatus(event.currentTarget.value as PreApplicationStatus)}
		/>
		<p class="text-muted">
			Applied on the original site? Record it here to track its progress. Opening the job link does
			not record an application.
		</p>
		<div>
			<Button variant="outline" size="sm" onclick={() => (dialogOpen = true)}>
				I applied to this job
			</Button>
		</div>
	</div>
{/if}

<Dialog
	bind:open={dialogOpen}
	title="Record your application"
	description="{job.title} at {job.company}"
>
	<form id="record-application" onsubmit={confirmApplied} class="flex flex-col gap-4">
		<Input label="Applied on" type="date" bind:value={appliedOn} required />
		<Textarea label="Notes (optional)" bind:value={notes} rows={3} />
	</form>
	{#snippet footer()}
		<Button variant="ghost" onclick={() => (dialogOpen = false)}>Cancel</Button>
		<Button type="submit" form="record-application" loading={busy}>Track application</Button>
	{/snippet}
</Dialog>
