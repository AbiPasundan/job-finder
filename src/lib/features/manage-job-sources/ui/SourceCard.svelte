<script lang="ts">
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import X from '@lucide/svelte/icons/x';
	import { SOURCE_CATALOG, type JobSource } from '#entities/job-source';
	import { getUserMessage } from '#shared/lib/errors';
	import { Badge, Button, Card, Input, Switch, toast } from '#shared/ui';
	import {
		addCompany,
		removeCompany,
		saveSourceConfiguration,
		setSourceEnabled,
		toConfigurationDraft,
		type CompanyErrors,
		type SourceConfigurationErrors
	} from '../model/manage-sources';

	interface Props {
		source: JobSource;
		onchange: (source: JobSource) => void;
	}

	let { source, onchange }: Props = $props();

	const definition = $derived(SOURCE_CATALOG[source.slug]);
	// The form keeps its own copy so typing is not lost when the source object is replaced.
	// svelte-ignore state_referenced_locally
	let draft = $state(toConfigurationDraft(source.configuration));
	// svelte-ignore state_referenced_locally
	let enabled = $state(source.isEnabled);
	let errors = $state<SourceConfigurationErrors>({});
	let toggling = $state(false);
	let saving = $state(false);

	let company = $state({ token: '', name: '' });
	let companyErrors = $state<CompanyErrors>({});
	let adding = $state(false);
	const companies = $derived(source.configuration.companies ?? []);

	async function add(event: SubmitEvent) {
		event.preventDefault();
		adding = true;
		try {
			const result = await addCompany(source, $state.snapshot(company));
			if (!result.ok) {
				companyErrors = result.errors;
				return;
			}
			toast.success(`${company.name.trim()} added to ${source.name}.`);
			company = { token: '', name: '' };
			companyErrors = {};
			onchange(result.source);
		} catch (error) {
			console.error('[manage-job-sources] Add company failed', error);
			toast.error(getUserMessage(error));
		} finally {
			adding = false;
		}
	}

	async function remove(token: string, name: string) {
		try {
			onchange(await removeCompany(source, token));
			toast.success(`${name} removed from ${source.name}. Jobs already collected are kept.`);
		} catch (error) {
			console.error('[manage-job-sources] Remove company failed', error);
			toast.error(getUserMessage(error));
		}
	}

	const STATUS = {
		ACTIVE: { label: 'Active', variant: 'success' },
		PAUSED: { label: 'Paused', variant: 'neutral' },
		UNAVAILABLE: { label: 'Unavailable', variant: 'warning' },
		ERROR: { label: 'Error', variant: 'destructive' }
	} as const;

	const METHOD = {
		JSON_API: 'Public JSON API',
		RSS: 'Public RSS feed',
		NONE: 'No permitted method'
	};

	const formatDate = (value: string) =>
		new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

	async function toggle(isEnabled: boolean) {
		toggling = true;
		try {
			onchange(await setSourceEnabled(source, isEnabled));
			toast.success(`${source.name} ${isEnabled ? 'enabled' : 'disabled'}.`);
		} catch (error) {
			console.error('[manage-job-sources] Toggle failed', error);
			toast.error(getUserMessage(error));
			enabled = !isEnabled;
		} finally {
			toggling = false;
		}
	}

	async function save(event: SubmitEvent) {
		event.preventDefault();
		saving = true;
		try {
			const result = await saveSourceConfiguration(source, $state.snapshot(draft));
			if (!result.ok) {
				errors = result.errors;
				return;
			}
			errors = {};
			draft = toConfigurationDraft(result.source.configuration);
			onchange(result.source);
			toast.success(`${source.name} settings saved.`);
		} catch (error) {
			console.error('[manage-job-sources] Save failed', error);
			toast.error(getUserMessage(error));
		} finally {
			saving = false;
		}
	}
</script>

<Card>
	<article aria-labelledby="source-{source.slug}" class="flex flex-col gap-4">
		<header class="flex flex-wrap items-start justify-between gap-3">
			<div class="flex flex-col gap-1">
				<div class="flex items-center gap-2">
					<h2 id="source-{source.slug}" class="text-base font-semibold text-foreground">
						{source.name}
					</h2>
					<Badge variant={STATUS[source.status].variant} dot>{STATUS[source.status].label}</Badge>
				</div>
				<p class="text-sm text-muted">{METHOD[definition.method]}</p>
			</div>
			{#if definition.isSupported}
				<Switch
					label="Collect from {source.name}"
					hideLabel
					bind:checked={enabled}
					disabled={toggling}
					onchange={toggle}
				/>
			{/if}
		</header>

		{#if definition.isSupported}
			<dl class="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
				<div class="flex gap-2">
					<dt class="text-muted">Last collected</dt>
					<dd class="text-foreground">
						{source.lastCollectedAt ? formatDate(source.lastCollectedAt) : 'Never'}
					</dd>
				</div>
				{#if source.nextCollectionAt && Date.parse(source.nextCollectionAt) > Date.now()}
					<div class="flex gap-2">
						<dt class="text-muted">Next allowed</dt>
						<dd class="text-foreground">{formatDate(source.nextCollectionAt)}</dd>
					</div>
				{/if}
				{#if source.lastError}
					<div class="flex gap-2 sm:col-span-2">
						<dt class="text-muted">Last error</dt>
						<dd class="text-destructive">{source.lastError}</dd>
					</div>
				{/if}
			</dl>

			{#if definition.companyBoard}
				<section aria-labelledby="companies-{source.slug}" class="flex flex-col gap-3">
					<h3 id="companies-{source.slug}" class="text-sm font-semibold text-foreground">
						Companies ({companies.length})
					</h3>
					{#if companies.length === 0}
						<p class="text-sm text-secondary">
							Add a company to collect its jobs from {source.name}.
						</p>
					{:else}
						<ul class="flex flex-wrap gap-2">
							{#each companies as item (item.token)}
								<li
									class="flex items-center gap-1 rounded-md border border-border py-0.5 pr-1 pl-2 text-sm"
								>
									<span class="text-foreground">{item.name}</span>
									<span class="text-muted">({item.token})</span>
									<Button
										variant="ghost"
										size="sm"
										aria-label="Remove {item.name}"
										onclick={() => remove(item.token, item.name)}
									>
										<X size={14} aria-hidden="true" />
									</Button>
								</li>
							{/each}
						</ul>
					{/if}
					<form onsubmit={add} class="flex flex-col gap-2" novalidate>
						<div class="grid gap-3 md:grid-cols-2">
							<Input
								label="Board name"
								bind:value={company.token}
								placeholder="gitlab"
								hint="The name in the job board URL: {definition.companyBoard.pageExample}"
								error={companyErrors.token}
							/>
							<Input
								label="Company name"
								bind:value={company.name}
								placeholder="GitLab"
								error={companyErrors.name}
							/>
						</div>
						{#if companyErrors.form}
							<p class="text-sm text-destructive" role="alert">{companyErrors.form}</p>
						{/if}
						<div>
							<Button type="submit" variant="outline" size="sm" loading={adding}>Add company</Button
							>
						</div>
					</form>
				</section>
			{/if}

			<form onsubmit={save} class="flex flex-col gap-3" novalidate>
				<div class="grid gap-3 md:grid-cols-[2fr_2fr_1fr]">
					<Input
						label="Keywords"
						bind:value={draft.searchKeywords}
						placeholder="svelte, typescript"
						hint="Comma-separated. Empty collects every listing."
						error={errors.searchKeywords}
					/>
					<Input
						label="Locations"
						bind:value={draft.locations}
						placeholder="worldwide, asia"
						hint="Comma-separated."
						error={errors.locations}
					/>
					<Input
						label="Max results"
						bind:value={draft.maxResults}
						inputmode="numeric"
						placeholder="No limit"
						error={errors.maxResults}
					/>
				</div>
				<div>
					<Button type="submit" variant="outline" size="sm" loading={saving}>Save settings</Button>
				</div>
			</form>
		{:else}
			<p class="text-sm text-secondary">
				{source.name} does not offer a permitted way to collect jobs automatically, so Job Finder never
				contacts it. You can still search there yourself.
			</p>
			<div>
				<Button
					href={definition.websiteUrl}
					target="_blank"
					rel="noopener noreferrer"
					variant="outline"
					size="sm"
				>
					Search on {source.name}
					<ExternalLink size={14} aria-hidden="true" />
				</Button>
			</div>
		{/if}
	</article>
</Card>
