<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';
	import { CONTROL_CLASSES, describedBy } from '../field/control';
	import Field from '../field/Field.svelte';

	interface Props extends Omit<HTMLInputAttributes, 'value' | 'class' | 'id'> {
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
		...rest
	}: Props = $props();
</script>

<Field {id} {label} {hint} {error} required={Boolean(required)} {hideLabel} class={className}>
	<input
		{id}
		bind:value
		{required}
		aria-invalid={error ? 'true' : undefined}
		aria-describedby={describedBy(id, error, hint)}
		class={[CONTROL_CLASSES, 'h-9 px-3']}
		{...rest}
	/>
</Field>
