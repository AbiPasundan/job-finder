<script lang="ts" generics="T extends string">
	import type { HTMLSelectAttributes } from 'svelte/elements';
	import { CONTROL_CLASSES, describedBy } from '../field/control';
	import Field from '../field/Field.svelte';

	interface Props extends Omit<HTMLSelectAttributes, 'value' | 'class' | 'id'> {
		id?: string;
		label: string;
		value: T;
		options: readonly { value: T; label: string }[];
		hint?: string;
		error?: string;
		hideLabel?: boolean;
		class?: string;
	}

	const uid = $props.id();

	let {
		label,
		value = $bindable(),
		options,
		hint,
		error,
		hideLabel,
		class: className,
		id = uid,
		required,
		...rest
	}: Props = $props();
</script>

<Field {id} {label} {hint} {error} required={Boolean(required)} {hideLabel} class={className}>
	<select
		{id}
		bind:value
		{required}
		aria-invalid={error ? 'true' : undefined}
		aria-describedby={describedBy(id, error, hint)}
		class={[CONTROL_CLASSES, 'h-9 py-0 pr-8 pl-3']}
		{...rest}
	>
		{#each options as option (option.value)}
			<option value={option.value}>{option.label}</option>
		{/each}
	</select>
</Field>
