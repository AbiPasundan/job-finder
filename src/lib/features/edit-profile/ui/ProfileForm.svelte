<script lang="ts">
	import Plus from '@lucide/svelte/icons/plus';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import X from '@lucide/svelte/icons/x';
	import type { Snippet } from 'svelte';
	import {
		LANGUAGE_PROFICIENCIES,
		type CandidateProfile,
		type CandidateProfileInput
	} from '#entities/candidate-profile';
	import { getSkillLabel, normalizeSkill } from '#entities/skill';
	import { getUserMessage } from '#shared/lib/errors';
	import { createId } from '#shared/lib/id';
	import { EMPLOYMENT_TYPES } from '#shared/types';
	import {
		Button,
		Card,
		Checkbox,
		Input,
		SectionHeader,
		Select,
		Textarea,
		toast
	} from '#shared/ui';
	import { saveProfile, type ProfileErrors } from '../model/save-profile';

	interface Props {
		draft: CandidateProfileInput;
		/** Id of the stored profile; absent until the profile is saved for the first time. */
		profileId?: string;
		onsaved: (profile: CandidateProfile) => void;
	}

	let { draft = $bindable(), profileId, onsaved }: Props = $props();

	let errors = $state<ProfileErrors>({});
	let saving = $state(false);
	let newSkill = $state('');
	let yearsText = $state(draft.yearsOfExperience?.toString() ?? '');

	const humanize = (value: string) =>
		value.charAt(0) + value.slice(1).toLowerCase().replaceAll('_', ' ');
	const EMPLOYMENT_OPTIONS = [
		{ value: '' as const, label: 'Not specified' },
		...EMPLOYMENT_TYPES.map((value) => ({ value, label: humanize(value) }))
	];
	const LANGUAGE_OPTIONS = [
		{ value: '' as const, label: 'Not specified' },
		...LANGUAGE_PROFICIENCIES.map((value) => ({ value, label: humanize(value) }))
	];
	const DATE_HINT = 'YYYY or YYYY-MM';

	function addSkill() {
		const name = newSkill.trim();
		if (!name) return;
		const normalizedName = normalizeSkill(name);
		if (!draft.skills.some((skill) => skill.normalizedName === normalizedName)) {
			draft.skills.push({ name: getSkillLabel(name), normalizedName });
		}
		newSkill = '';
	}

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		// A number input binds a number once the user types, so normalise before trimming.
		const years = String(yearsText ?? '').trim();
		draft.yearsOfExperience = years === '' ? undefined : Number(years);
		saving = true;
		try {
			const result = await saveProfile($state.snapshot(draft), profileId);
			if (result.ok) {
				errors = {};
				toast.success('Profile saved.');
				onsaved(result.profile);
			} else {
				errors = result.errors;
				toast.error('Some fields need your attention.');
				// Move focus to the first invalid control for keyboard and screen-reader users.
				queueMicrotask(() =>
					document.querySelector<HTMLElement>('form [aria-invalid="true"]')?.focus()
				);
			}
		} catch (error) {
			console.error('[edit-profile] Save failed', error);
			toast.error(getUserMessage(error));
		} finally {
			saving = false;
		}
	}
</script>

{#snippet section(title: string, subtitle: string, body: Snippet, actions?: Snippet)}
	<Card>
		<SectionHeader {title} {subtitle} {actions} class="mb-4" />
		{@render body()}
	</Card>
{/snippet}

{#snippet removeButton(label: string, onclick: () => void)}
	<Button variant="ghost" size="sm" aria-label={label} {onclick}>
		<Trash2 size={14} aria-hidden="true" />
	</Button>
{/snippet}

<form class="flex flex-col gap-6" novalidate onsubmit={submit}>
	{#snippet personal()}
		<div class="grid gap-4 sm:grid-cols-2">
			<Input label="Full name" required bind:value={draft.fullName} error={errors.fullName} />
			<Input label="Headline" bind:value={draft.headline} placeholder="e.g. Frontend Developer" />
			<Input label="Email" type="email" bind:value={draft.email} error={errors.email} />
			<Input label="Phone" type="tel" bind:value={draft.phone} />
			<Input label="City" bind:value={draft.location.city} />
			<Input label="Region" bind:value={draft.location.region} />
			<Input label="Country" bind:value={draft.location.country} />
			<Input
				label="Years of experience"
				type="number"
				min="0"
				step="0.5"
				bind:value={yearsText}
				error={errors.yearsOfExperience}
			/>
		</div>
	{/snippet}
	{@render section('Personal information', 'How employers can identify and reach you.', personal)}

	{#snippet summary()}
		<Textarea label="Professional summary" hideLabel rows={5} bind:value={draft.summary} />
	{/snippet}
	{@render section(
		'Professional summary',
		'A short introduction of your experience and goals.',
		summary
	)}

	{#snippet skills()}
		{#if draft.skills.length > 0}
			<ul class="mb-4 flex flex-wrap gap-2" aria-label="Skills">
				{#each draft.skills as skill, index (skill.normalizedName)}
					<li
						class="inline-flex items-center gap-1 rounded-tag border border-border bg-subtle py-1 pr-1 pl-2.5 text-xs text-foreground"
					>
						{skill.name}
						<button
							type="button"
							class="rounded-sm p-0.5 text-muted hover:bg-surface hover:text-foreground"
							aria-label="Remove {skill.name}"
							onclick={() => draft.skills.splice(index, 1)}
						>
							<X size={12} aria-hidden="true" />
						</button>
					</li>
				{/each}
			</ul>
		{/if}
		<div class="flex items-end gap-2">
			<Input
				label="Add a skill"
				class="flex-1"
				bind:value={newSkill}
				placeholder="e.g. TypeScript"
				onkeydown={(event) => {
					if (event.key === 'Enter') {
						event.preventDefault();
						addSkill();
					}
				}}
			/>
			<Button variant="outline" onclick={addSkill}>Add</Button>
		</div>
	{/snippet}
	{@render section('Skills', 'Skills are compared with job requirements when matching.', skills)}

	{#snippet experienceActions()}
		<Button
			variant="outline"
			size="sm"
			onclick={() =>
				draft.workExperiences.push({ id: createId(), company: '', position: '', isCurrent: false })}
		>
			<Plus size={14} aria-hidden="true" /> Add
		</Button>
	{/snippet}
	{#snippet experiences()}
		{#each draft.workExperiences as item, index (item.id)}
			{@const path = `workExperiences.${index}`}
			<fieldset class="border-b border-border pb-4 not-first:pt-4 last:border-0 last:pb-0">
				<legend class="sr-only">Experience {index + 1}</legend>
				<div class="grid gap-4 sm:grid-cols-2">
					<Input
						label="Position"
						required
						bind:value={item.position}
						error={errors[`${path}.position`]}
					/>
					<Input
						label="Company"
						required
						bind:value={item.company}
						error={errors[`${path}.company`]}
					/>
					<Select
						label="Employment type"
						options={EMPLOYMENT_OPTIONS}
						bind:value={
							() => item.employmentType ?? '',
							(value) => (item.employmentType = value === '' ? undefined : value)
						}
						hint="Choose Freelance for freelance work."
					/>
					<div class="grid grid-cols-2 gap-4">
						<Input
							label="Start"
							bind:value={item.startDate}
							hint={DATE_HINT}
							error={errors[`${path}.startDate`]}
						/>
						<Input
							label="End"
							bind:value={item.endDate}
							disabled={item.isCurrent}
							hint={DATE_HINT}
							error={errors[`${path}.endDate`]}
						/>
					</div>
					<Textarea
						label="Description"
						class="sm:col-span-2"
						rows={3}
						bind:value={item.description}
					/>
				</div>
				<div class="mt-3 flex items-center justify-between">
					<Checkbox label="I currently work here" bind:checked={item.isCurrent} />
					{@render removeButton(`Remove experience ${index + 1}`, () =>
						draft.workExperiences.splice(index, 1)
					)}
				</div>
			</fieldset>
		{:else}
			<p class="text-sm text-muted">No work experience added.</p>
		{/each}
	{/snippet}
	{@render section(
		'Work experience',
		'Employment and freelance work. Add personal projects under Projects.',
		experiences,
		experienceActions
	)}

	{#snippet educationActions()}
		<Button
			variant="outline"
			size="sm"
			onclick={() => draft.education.push({ id: createId(), institution: '', isCurrent: false })}
		>
			<Plus size={14} aria-hidden="true" /> Add
		</Button>
	{/snippet}
	{#snippet education()}
		{#each draft.education as item, index (item.id)}
			{@const path = `education.${index}`}
			<fieldset class="border-b border-border pb-4 not-first:pt-4 last:border-0 last:pb-0">
				<legend class="sr-only">Education {index + 1}</legend>
				<div class="grid gap-4 sm:grid-cols-2">
					<Input
						label="Institution"
						required
						bind:value={item.institution}
						error={errors[`${path}.institution`]}
					/>
					<Input label="Degree" bind:value={item.degree} />
					<Input label="Field of study" bind:value={item.fieldOfStudy} />
					<div class="grid grid-cols-2 gap-4">
						<Input
							label="Start"
							bind:value={item.startDate}
							hint={DATE_HINT}
							error={errors[`${path}.startDate`]}
						/>
						<Input
							label="End"
							bind:value={item.endDate}
							disabled={item.isCurrent}
							hint={DATE_HINT}
							error={errors[`${path}.endDate`]}
						/>
					</div>
				</div>
				<div class="mt-3 flex items-center justify-between">
					<Checkbox label="Currently studying" bind:checked={item.isCurrent} />
					{@render removeButton(`Remove education ${index + 1}`, () =>
						draft.education.splice(index, 1)
					)}
				</div>
			</fieldset>
		{:else}
			<p class="text-sm text-muted">No education added.</p>
		{/each}
	{/snippet}
	{@render section('Education', 'Schools, degrees and courses.', education, educationActions)}

	{#snippet languageActions()}
		<Button variant="outline" size="sm" onclick={() => draft.languages.push({ name: '' })}>
			<Plus size={14} aria-hidden="true" /> Add
		</Button>
	{/snippet}
	{#snippet languages()}
		{#each draft.languages as item, index (item)}
			<div class="flex items-start gap-2 not-first:mt-3">
				<div class="grid flex-1 gap-4 sm:grid-cols-2">
					<Input
						label="Language"
						required
						bind:value={item.name}
						error={errors[`languages.${index}.name`]}
					/>
					<Select
						label="Proficiency"
						options={LANGUAGE_OPTIONS}
						bind:value={
							() => item.proficiency ?? '',
							(value) => (item.proficiency = value === '' ? undefined : value)
						}
					/>
				</div>
				<div class="pt-6">
					{@render removeButton(`Remove language ${index + 1}`, () =>
						draft.languages.splice(index, 1)
					)}
				</div>
			</div>
		{:else}
			<p class="text-sm text-muted">No languages added.</p>
		{/each}
	{/snippet}
	{@render section('Languages', 'Languages you can work in.', languages, languageActions)}

	{#snippet projectActions()}
		<Button
			variant="outline"
			size="sm"
			onclick={() => (draft.projects ??= []).push({ id: createId(), name: '', skills: [] })}
		>
			<Plus size={14} aria-hidden="true" /> Add
		</Button>
	{/snippet}
	{#snippet projects()}
		{#each draft.projects ?? [] as item, index (item.id)}
			{@const path = `projects.${index}`}
			<fieldset class="border-b border-border pb-4 not-first:pt-4 last:border-0 last:pb-0">
				<legend class="sr-only">Project {index + 1}</legend>
				<div class="grid gap-4 sm:grid-cols-2">
					<Input
						label="Project name"
						required
						bind:value={item.name}
						error={errors[`${path}.name`]}
					/>
					<Input label="Link" type="url" bind:value={item.url} error={errors[`${path}.url`]} />
					<Textarea
						label="Description"
						class="sm:col-span-2"
						rows={2}
						bind:value={item.description}
					/>
				</div>
				<div class="mt-3 flex justify-end">
					{@render removeButton(`Remove project ${index + 1}`, () =>
						draft.projects?.splice(index, 1)
					)}
				</div>
			</fieldset>
		{:else}
			<p class="text-sm text-muted">No projects added.</p>
		{/each}
	{/snippet}
	{@render section(
		'Projects',
		'Personal projects count as relevant experience, not as employment.',
		projects,
		projectActions
	)}

	{#snippet stringList(field: 'links' | 'certifications', label: string, type: string)}
		{#each draft[field] ?? [] as entry, index (index)}
			<div class="flex items-start gap-2 not-first:mt-3">
				<Input
					{label}
					hideLabel
					{type}
					class="flex-1"
					bind:value={() => entry, (value) => ((draft[field] ??= [])[index] = value)}
					error={errors[`${field}.${index}`]}
				/>
				{@render removeButton(`Remove ${label.toLowerCase()} ${index + 1}`, () =>
					draft[field]?.splice(index, 1)
				)}
			</div>
		{/each}
		<Button variant="outline" size="sm" class="mt-3" onclick={() => (draft[field] ??= []).push('')}>
			<Plus size={14} aria-hidden="true" /> Add {label.toLowerCase()}
		</Button>
	{/snippet}
	{#snippet extras()}
		<div class="grid gap-6 sm:grid-cols-2">
			<div>
				<h3 class="mb-2 text-sm font-medium text-foreground">Links</h3>
				{@render stringList('links', 'Link', 'url')}
			</div>
			<div>
				<h3 class="mb-2 text-sm font-medium text-foreground">Certifications</h3>
				{@render stringList('certifications', 'Certification', 'text')}
			</div>
		</div>
	{/snippet}
	{@render section(
		'Links and certifications',
		'Portfolio, LinkedIn, GitHub and certificates.',
		extras
	)}

	<div
		class="sticky bottom-0 -mx-1 flex justify-end gap-2 bg-background/90 px-1 py-3 backdrop-blur"
	>
		<Button type="submit" loading={saving}>Save profile</Button>
	</div>
</form>
