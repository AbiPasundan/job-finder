<script lang="ts">
	import {
		APPLICATION_EVENT_LABELS,
		APPLICATION_STATUS_LABELS,
		APPLICATION_STATUS_VARIANTS,
		type Application
	} from '#entities/application';
	import { getUserMessage } from '#shared/lib/errors';
	import { APPLICATION_STATUSES, type ApplicationStatus } from '#shared/types';
	import { Badge, Button, Input, Select, Textarea, toast } from '#shared/ui';
	import { updateApplicationDetails, updateApplicationStatus } from '../model/track-application';
	import { fromDateInput, toDateInput } from '../model/date-input';

	interface Props {
		application: Application;
		onchange: (application: Application) => void;
	}

	let { application, onchange }: Props = $props();

	const STATUS_OPTIONS = APPLICATION_STATUSES.map((status) => ({
		value: status,
		label: APPLICATION_STATUS_LABELS[status]
	}));

	// Form copies of the stored values; the stored application changes only on save.
	// svelte-ignore state_referenced_locally
	let nextStatus = $state<ApplicationStatus>(application.status);
	let statusNote = $state('');
	let statusDate = $state(toDateInput(new Date().toISOString()));
	// svelte-ignore state_referenced_locally
	let notes = $state(application.notes ?? '');
	// svelte-ignore state_referenced_locally
	let appliedAt = $state(application.appliedAt ? toDateInput(application.appliedAt) : '');
	let busy = $state(false);

	const formatDate = (value: string) =>
		new Date(value).toLocaleDateString(undefined, { dateStyle: 'medium' });

	async function run(action: () => Promise<Application>, success: string) {
		busy = true;
		try {
			onchange(await action());
			toast.success(success);
		} catch (error) {
			console.error('[track-application] Update failed', error);
			toast.error(getUserMessage(error));
		} finally {
			busy = false;
		}
	}

	function changeStatus(event: SubmitEvent) {
		event.preventDefault();
		run(
			() =>
				updateApplicationStatus(application.id, nextStatus, {
					date: fromDateInput(statusDate) ?? new Date().toISOString(),
					description: statusNote
				}),
			`Status changed to ${APPLICATION_STATUS_LABELS[nextStatus]}.`
		).then(() => (statusNote = ''));
	}

	function saveDetails(event: SubmitEvent) {
		event.preventDefault();
		run(
			() =>
				updateApplicationDetails(application.id, { notes, appliedAt: fromDateInput(appliedAt) }),
			'Application details saved.'
		);
	}
</script>

<div class="flex flex-col gap-6 text-sm">
	<div class="flex items-center gap-2">
		<span class="text-muted">Status</span>
		<Badge variant={APPLICATION_STATUS_VARIANTS[application.status]} dot>
			{APPLICATION_STATUS_LABELS[application.status]}
		</Badge>
	</div>

	<form onsubmit={changeStatus} class="flex flex-col gap-3" aria-label="Change status">
		<div class="grid gap-3 sm:grid-cols-2">
			<Select label="New status" bind:value={nextStatus} options={STATUS_OPTIONS} />
			<Input label="Date" type="date" bind:value={statusDate} />
		</div>
		<Input
			label="What happened (optional)"
			bind:value={statusNote}
			placeholder="e.g. Technical interview booked"
		/>
		<div>
			<Button type="submit" size="sm" disabled={busy || nextStatus === application.status}>
				Update status
			</Button>
		</div>
	</form>

	<form onsubmit={saveDetails} class="flex flex-col gap-3" aria-label="Application details">
		<Input label="Applied on" type="date" bind:value={appliedAt} />
		<Textarea
			label="Notes"
			bind:value={notes}
			rows={4}
			placeholder="Contacts, salary discussed, follow-ups…"
		/>
		<div>
			<Button type="submit" variant="outline" size="sm" loading={busy}>Save details</Button>
		</div>
	</form>

	<section aria-labelledby="history-{application.id}">
		<h3 id="history-{application.id}" class="mb-2 font-medium text-foreground">History</h3>
		<ol class="flex flex-col gap-2 border-l border-border pl-4">
			{#each [...application.events].reverse() as event (event.id)}
				<li>
					<p class="text-foreground">{APPLICATION_EVENT_LABELS[event.type]}</p>
					<p class="text-xs text-muted">{formatDate(event.date)}</p>
					{#if event.description}<p class="text-secondary">{event.description}</p>{/if}
				</li>
			{/each}
		</ol>
	</section>
</div>
