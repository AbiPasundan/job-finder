<script lang="ts">
	import { EMPLOYMENT_TYPE_LABELS, EXPERIENCE_LEVEL_LABELS, WORK_MODE_LABELS } from '#entities/job';
	import type { JobPreference } from '#entities/job-preference';
	import { getUserMessage } from '#shared/lib/errors';
	import {
		EMPLOYMENT_TYPES,
		EXPERIENCE_LEVELS,
		SALARY_PERIODS,
		WORK_MODES,
		type SalaryPeriod
	} from '#shared/types';
	import { Button, Card, Checkbox, Input, SectionHeader, Select, toast } from '#shared/ui';
	import {
		savePreferences,
		toPreferenceDraft,
		type PreferenceDraft,
		type PreferenceErrors
	} from '../model/preferences';

	interface Props {
		preference?: JobPreference;
		onsaved: (preference: JobPreference) => void;
	}

	let { preference, onsaved }: Props = $props();

	// svelte-ignore state_referenced_locally
	let draft = $state<PreferenceDraft>(toPreferenceDraft(preference));
	let errors = $state<PreferenceErrors>({});
	let saving = $state(false);

	const PERIOD_LABELS: Record<SalaryPeriod, string> = {
		HOUR: 'Per hour',
		DAY: 'Per day',
		MONTH: 'Per month',
		YEAR: 'Per year',
		UNKNOWN: 'Unspecified'
	};
	const PERIOD_OPTIONS = SALARY_PERIODS.filter((period) => period !== 'UNKNOWN').map((period) => ({
		value: period,
		label: PERIOD_LABELS[period]
	}));

	function toggle<T extends string>(list: T[], value: T, checked: boolean): T[] {
		return checked ? [...list, value] : list.filter((item) => item !== value);
	}

	async function save(event: SubmitEvent) {
		event.preventDefault();
		saving = true;
		try {
			const result = await savePreferences($state.snapshot(draft), preference);
			if (!result.ok) {
				errors = result.errors;
				toast.error('Some preferences are not valid. Check the highlighted fields.');
				return;
			}
			errors = {};
			draft = toPreferenceDraft(result.preference);
			onsaved(result.preference);
			toast.success('Preferences saved. Matches are being updated.');
		} catch (error) {
			console.error('[manage-job-preferences] Save failed', error);
			toast.error(getUserMessage(error));
		} finally {
			saving = false;
		}
	}
</script>

<!-- Numeric fields are text inputs: the draft keeps the typed text so validation can report it. -->
<form onsubmit={save} class="flex flex-col gap-6" novalidate>
	<Card>
		<SectionHeader title="What you are looking for" class="mb-4" />
		<div class="flex flex-col gap-5">
			<Input
				label="Target job titles and roles"
				bind:value={draft.targetRoles}
				placeholder="Frontend Developer, UI Engineer"
				hint="Comma-separated."
				error={errors.targetRoles}
			/>
			<fieldset class="flex flex-col gap-2">
				<legend class="mb-2 text-sm font-medium text-foreground">Experience levels</legend>
				<div class="grid gap-2 sm:grid-cols-3">
					{#each EXPERIENCE_LEVELS.filter((level) => level !== 'UNKNOWN') as level (level)}
						<Checkbox
							label={EXPERIENCE_LEVEL_LABELS[level]}
							checked={draft.experienceLevels.includes(level)}
							onchange={(event) =>
								(draft.experienceLevels = toggle(
									draft.experienceLevels,
									level,
									event.currentTarget.checked
								))}
						/>
					{/each}
				</div>
			</fieldset>
			<fieldset class="flex flex-col gap-2">
				<legend class="mb-2 text-sm font-medium text-foreground">Employment types</legend>
				<div class="grid gap-2 sm:grid-cols-3">
					{#each EMPLOYMENT_TYPES.filter((type) => type !== 'UNKNOWN') as type (type)}
						<Checkbox
							label={EMPLOYMENT_TYPE_LABELS[type]}
							checked={draft.employmentTypes.includes(type)}
							onchange={(event) =>
								(draft.employmentTypes = toggle(
									draft.employmentTypes,
									type,
									event.currentTarget.checked
								))}
						/>
					{/each}
				</div>
			</fieldset>
		</div>
	</Card>

	<Card>
		<SectionHeader title="Where you want to work" class="mb-4" />
		<div class="flex flex-col gap-5">
			<fieldset class="flex flex-col gap-2">
				<legend class="mb-2 text-sm font-medium text-foreground">Work modes</legend>
				<div class="grid gap-2 sm:grid-cols-3">
					{#each WORK_MODES.filter((mode) => mode !== 'UNKNOWN') as mode (mode)}
						<Checkbox
							label={WORK_MODE_LABELS[mode]}
							checked={draft.workModes.includes(mode)}
							onchange={(event) =>
								(draft.workModes = toggle(draft.workModes, mode, event.currentTarget.checked))}
						/>
					{/each}
				</div>
			</fieldset>
			<div class="grid gap-4 md:grid-cols-2">
				<Input
					label="Preferred countries"
					bind:value={draft.targetCountries}
					placeholder="Indonesia, Singapore"
					hint="Comma-separated. On-site jobs here count as relocation you accept."
					error={errors.targetCountries}
				/>
				<Input
					label="Preferred cities or regions"
					bind:value={draft.preferredLocations}
					placeholder="Jakarta, Southeast Asia"
					hint="Comma-separated."
					error={errors.preferredLocations}
				/>
			</div>
			<Input
				label="Excluded countries"
				bind:value={draft.excludedCountries}
				placeholder="Comma-separated"
				hint="Jobs in these countries are left out of your best matches."
				error={errors.excludedCountries}
			/>
		</div>
	</Card>

	<Card>
		<SectionHeader title="Salary" class="mb-4" />
		<div class="grid gap-4 md:grid-cols-3">
			<Input
				label="Minimum salary"
				inputmode="numeric"
				bind:value={draft.minSalary}
				placeholder="No minimum"
				error={errors.minSalary}
			/>
			<Input
				label="Currency"
				bind:value={draft.salaryCurrency}
				maxlength={3}
				error={errors.salaryCurrency}
			/>
			<Select label="Period" bind:value={draft.salaryPeriod} options={PERIOD_OPTIONS} />
		</div>
		<p class="mt-3 text-xs text-muted">
			Used when your CV profile has no salary expectation. Salaries in other currencies are not
			compared.
		</p>
	</Card>

	<Card>
		<SectionHeader title="Matching" class="mb-4" />
		<div class="flex flex-col gap-5">
			<Input
				label="Minimum match score for recommendations"
				inputmode="numeric"
				bind:value={draft.minimumMatchScore}
				hint="0–100. Jobs below this score are still listed in Discover Jobs."
				error={errors.minimumMatchScore}
				class="max-w-xs"
			/>
			<Input
				label="Excluded keywords"
				bind:value={draft.excludedKeywords}
				placeholder="crypto, gambling"
				hint="Comma-separated. Jobs that mention them are left out of your best matches."
				error={errors.excludedKeywords}
			/>
			<Checkbox
				label="Recommend jobs with unknown information"
				description="When off, jobs whose eligibility is unknown or whose match has low confidence are not recommended."
				bind:checked={draft.includeUnknownInformation}
			/>
		</div>
	</Card>

	<div>
		<Button type="submit" loading={saving}>Save preferences</Button>
	</div>
</form>
