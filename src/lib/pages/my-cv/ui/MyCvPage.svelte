<script lang="ts">
	import FileText from '@lucide/svelte/icons/file-text';
	import Info from '@lucide/svelte/icons/info';
	import { onMount } from 'svelte';
	import {
		candidateProfileRepository,
		createEmptyProfile,
		mergeExtractedProfile,
		toProfileInput,
		type CandidateProfile,
		type CandidateProfileInput
	} from '#entities/candidate-profile';
	import { resumeRepository, type Resume } from '#entities/resume';
	import { matching } from '#features/calculate-job-match';
	import { ProfileForm } from '#features/edit-profile';
	import { CvList } from '#features/manage-cv';
	import { CvUploader, type UploadResult } from '#features/upload-cv';
	import { getUserMessage } from '#shared/lib/errors';
	import {
		Card,
		EmptyState,
		ErrorState,
		LoadingState,
		PageHeader,
		SectionHeader,
		toast
	} from '#shared/ui';

	let loading = $state(true);
	let loadError = $state<string>();
	let profile = $state<CandidateProfile>();
	let resumes = $state<Resume[]>([]);
	let draft = $state<CandidateProfileInput>(createEmptyProfile());
	let reviewing = $state(false);

	async function loadResumes() {
		resumes = await resumeRepository.listByVersion();
	}

	async function load() {
		loading = true;
		loadError = undefined;
		try {
			const [stored] = await Promise.all([candidateProfileRepository.getActive(), loadResumes()]);
			profile = stored;
			draft = stored ? toProfileInput(stored) : createEmptyProfile();
		} catch (error) {
			console.error('[my-cv] Failed to load', error);
			loadError = getUserMessage(error);
		} finally {
			loading = false;
		}
	}

	async function handleUploaded({ resume, extracted }: UploadResult) {
		await loadResumes().catch((error: unknown) => toast.error(getUserMessage(error)));
		if (!extracted) {
			toast.info(resume.analysisError ?? 'The CV was saved, but no text could be read.');
			return;
		}
		// Extracted values only fill empty fields of the draft; nothing is saved until the user does.
		draft = mergeExtractedProfile($state.snapshot(draft), extracted);
		reviewing = true;
		toast.success('CV uploaded. Review the suggested profile information below.');
	}

	function handleSaved(saved: CandidateProfile) {
		profile = saved;
		draft = toProfileInput(saved);
		reviewing = false;
		void matching.refresh();
	}

	onMount(load);
</script>

<svelte:head>
	<title>My CV · Job Finder</title>
</svelte:head>

<PageHeader title="My CV" subtitle="Upload your CV and manage your candidate profile." />

{#if loading}
	<LoadingState label="Loading your profile…" />
{:else if loadError}
	<Card><ErrorState message={loadError} onretry={load} /></Card>
{:else}
	<div class="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] xl:items-start">
		<div class="flex flex-col gap-6 xl:sticky xl:top-6">
			<Card>
				<SectionHeader
					title="CV documents"
					subtitle="Files stay in this browser and are never uploaded to a server."
					class="mb-4"
				/>
				<CvUploader onuploaded={handleUploaded} class="mb-4" />
				{#if resumes.length > 0}
					<CvList
						{resumes}
						onchange={() => loadResumes().catch((e: unknown) => toast.error(getUserMessage(e)))}
					/>
				{:else}
					<EmptyState
						icon={FileText}
						title="No CV uploaded"
						description="Upload a PDF or DOCX CV to fill your candidate profile."
					/>
				{/if}
			</Card>
		</div>

		<div class="flex flex-col gap-4">
			{#if reviewing}
				<div
					role="status"
					class="flex gap-3 rounded-card border border-info-line bg-info-soft p-4 text-sm text-info"
				>
					<Info size={18} class="mt-0.5 shrink-0" aria-hidden="true" />
					<p>
						Information read from your CV was added to empty fields. It may be incomplete or wrong:
						check it, correct it, then save. Information you already had was kept.
					</p>
				</div>
			{:else if !profile}
				<p class="text-sm text-muted">
					No profile saved yet. Upload a CV to pre-fill it, or fill it in yourself.
				</p>
			{/if}
			<ProfileForm bind:draft profileId={profile?.id} onsaved={handleSaved} />
		</div>
	</div>
{/if}
