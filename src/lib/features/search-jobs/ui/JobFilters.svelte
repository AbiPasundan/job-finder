<script lang="ts">
	import Search from '@lucide/svelte/icons/search';
	import X from '@lucide/svelte/icons/x';
	import { EMPLOYMENT_TYPE_LABELS, JOB_STATUS_LABELS, WORK_MODE_LABELS } from '#entities/job';
	import { Button, Checkbox, Input, Select } from '#shared/ui';
	import { EMPLOYMENT_TYPES, JOB_STATUSES, WORK_MODES } from '#shared/types';
	import {
		DEFAULT_JOB_QUERY,
		isFiltered,
		type JobQuery,
		type JobSort,
		type PostedWithin
	} from '../model/job-query';

	interface Props {
		query: JobQuery;
		sources: { id: string; name: string }[];
		countries: string[];
		/** Hides the status filter when the list is already limited to one status. */
		hideStatuses?: boolean;
		/** The user's target roles; `undefined` hides the "fits me" filter (e.g. saved jobs). */
		targetRoles?: string[];
		/** Called with the complete new query whenever the user changes something. */
		onchange: (query: JobQuery) => void;
	}

	let { query, sources, countries, hideStatuses = false, targetRoles, onchange }: Props = $props();

	// The search box keeps its own text and applies it on submit, not on every keystroke.
	let searchText = $derived(query.q);
	// Starts open only when the page is loaded with filters; afterwards the user decides.
	// svelte-ignore state_referenced_locally
	let filtersOpen = $state(isFiltered({ ...query, q: '' }));

	const SORT_OPTIONS: { value: JobSort; label: string }[] = [
		{ value: 'newest', label: 'Newest first' },
		{ value: 'oldest', label: 'Oldest first' },
		{ value: 'collected', label: 'Recently collected' },
		{ value: 'match', label: 'Best match' },
		{ value: 'salary', label: 'Highest salary' }
	];

	const POSTED_OPTIONS: { value: PostedWithin; label: string }[] = [
		{ value: 'any', label: 'Any time' },
		{ value: '1', label: 'Last 24 hours' },
		{ value: '7', label: 'Last 7 days' },
		{ value: '30', label: 'Last 30 days' }
	];

	const countryOptions = $derived([
		{ value: '', label: 'Any country' },
		...countries.map((country) => ({ value: country, label: country }))
	]);

	function update(changes: Partial<JobQuery>) {
		onchange({ ...query, ...changes });
	}

	function toggle<T extends string>(list: T[], value: T, checked: boolean): T[] {
		return checked ? [...list, value] : list.filter((item) => item !== value);
	}

	function submitSearch(event: SubmitEvent) {
		event.preventDefault();
		update({ q: searchText.trim() });
	}
</script>

<div class="flex flex-col gap-4">
	<form role="search" onsubmit={submitSearch} class="flex flex-wrap items-end gap-3">
		<Input
			type="search"
			label="Search keywords"
			hideLabel
			placeholder="Search title, company, skills or description"
			bind:value={searchText}
			class="min-w-56 flex-1"
		/>
		<Button type="submit">
			<Search size={16} aria-hidden="true" />
			Search
		</Button>
		{#if query.q}
			<Button variant="ghost" onclick={() => update({ q: '' })}>
				<X size={16} aria-hidden="true" />
				Clear search
			</Button>
		{/if}
		<Select
			label="Sort by"
			hideLabel
			value={query.sort}
			options={SORT_OPTIONS}
			onchange={(event) => update({ sort: event.currentTarget.value as JobSort })}
			class="w-44"
		/>
	</form>

	{#if targetRoles}
		<Checkbox
			label="Only jobs that fit my target roles and preferences"
			checked={query.matchRoles}
			description={targetRoles.length > 0
				? `Titles matching ${targetRoles.join(', ')}; excluded countries and keywords hidden. Turn off to see all jobs.`
				: 'Add target roles in Preferences or a headline on My CV to filter by job title.'}
			onchange={(event) => update({ matchRoles: event.currentTarget.checked })}
		/>
	{/if}

	<details class="group rounded-card border border-border bg-surface" bind:open={filtersOpen}>
		<summary
			class="flex cursor-pointer items-center justify-between px-4 py-3 text-sm font-medium text-foreground"
		>
			Filters
			{#if isFiltered({ ...query, q: '' })}
				<span class="text-xs font-normal text-primary-strong">Active</span>
			{/if}
		</summary>
		<div class="grid gap-5 border-t border-border p-4 md:grid-cols-2 xl:grid-cols-4">
			<Input
				label="Location"
				placeholder="e.g. Europe, Worldwide"
				value={query.location}
				onchange={(event) => update({ location: event.currentTarget.value.trim() })}
			/>
			<Select
				label="Country"
				value={query.country}
				options={countryOptions}
				onchange={(event) => update({ country: event.currentTarget.value })}
			/>
			<Input
				label="Minimum yearly salary (USD)"
				type="number"
				min="0"
				step="1000"
				placeholder="Any"
				value={query.minSalary ? String(query.minSalary) : ''}
				onchange={(event) =>
					update({ minSalary: Math.max(0, Math.floor(Number(event.currentTarget.value) || 0)) })}
				hint="Only listings with a comparable salary match."
			/>
			<Select
				label="Published"
				value={query.postedWithin}
				options={POSTED_OPTIONS}
				onchange={(event) => update({ postedWithin: event.currentTarget.value as PostedWithin })}
			/>
			{#if !hideStatuses}
				<Checkbox
					label="Show expired jobs"
					checked={query.showExpired}
					onchange={(event) => update({ showExpired: event.currentTarget.checked })}
				/>
			{/if}

			<fieldset class="flex flex-col gap-2">
				<legend class="mb-2 text-sm font-medium text-foreground">Source</legend>
				{#each sources as source (source.id)}
					<Checkbox
						label={source.name}
						checked={query.sources.includes(source.id)}
						onchange={(event) =>
							update({ sources: toggle(query.sources, source.id, event.currentTarget.checked) })}
					/>
				{/each}
			</fieldset>
			<fieldset class="flex flex-col gap-2">
				<legend class="mb-2 text-sm font-medium text-foreground">Work mode</legend>
				{#each WORK_MODES as mode (mode)}
					<Checkbox
						label={WORK_MODE_LABELS[mode]}
						checked={query.workModes.includes(mode)}
						onchange={(event) =>
							update({ workModes: toggle(query.workModes, mode, event.currentTarget.checked) })}
					/>
				{/each}
			</fieldset>
			<fieldset class="flex flex-col gap-2">
				<legend class="mb-2 text-sm font-medium text-foreground">Employment type</legend>
				{#each EMPLOYMENT_TYPES as type (type)}
					<Checkbox
						label={EMPLOYMENT_TYPE_LABELS[type]}
						checked={query.employmentTypes.includes(type)}
						onchange={(event) =>
							update({
								employmentTypes: toggle(query.employmentTypes, type, event.currentTarget.checked)
							})}
					/>
				{/each}
			</fieldset>
			{#if !hideStatuses}
				<fieldset class="flex flex-col gap-2">
					<legend class="mb-2 text-sm font-medium text-foreground">Status</legend>
					{#each JOB_STATUSES as status (status)}
						<Checkbox
							label={JOB_STATUS_LABELS[status]}
							checked={query.statuses.includes(status)}
							onchange={(event) =>
								update({ statuses: toggle(query.statuses, status, event.currentTarget.checked) })}
						/>
					{/each}
				</fieldset>
			{/if}
		</div>
		{#if isFiltered({ ...query, q: '' })}
			<div class="border-t border-border px-4 py-3">
				<Button
					variant="outline"
					size="sm"
					onclick={() => onchange({ ...DEFAULT_JOB_QUERY, q: query.q, sort: query.sort })}
				>
					Clear filters
				</Button>
			</div>
		{/if}
	</details>
</div>
