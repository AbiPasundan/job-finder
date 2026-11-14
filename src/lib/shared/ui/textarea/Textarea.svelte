<script lang="ts">
	import type { HTMLTextareaAttributes } from 'svelte/elements';
	import { CONTROL_CLASSES, describedBy } from '../field/control';
	import Field from '../field/Field.svelte';

	interface Props extends Omit<HTMLTextareaAttributes, 'value' | 'class' | 'id'> {
		id?: string;
		label: string;
		value?: string;
		hint?: string;
		error?: string;
		hideLabel?: boolean;
		class?: string;
	}

	const uid = $props.id();

	let {
		label,
		value = $bindable(''),
		hint,
		error,
		hideLabel,
		class: className,
		id = uid,
		required,
		rows = 4,
		...rest
	}: Props = $props();
</script>

<Field {id} {label} {hint} {error} required={Boolean(required)} {hideLabel} class={className}>
	<textarea
		{id}
		bind:value
		{required}
		{rows}
		aria-invalid={error ? 'true' : undefined}
		aria-describedby={describedBy(id, error, hint)}
		class={[CONTROL_CLASSES, 'px-3 py-2']}
		{...rest}></textarea>
</Field>
