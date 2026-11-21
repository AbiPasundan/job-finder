<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';

	interface Props extends Omit<HTMLInputAttributes, 'checked' | 'class' | 'type'> {
		label: string;
		checked?: boolean;
		description?: string;
		class?: string;
	}

	const uid = $props.id();

	let {
		label,
		checked = $bindable(false),
		description,
		class: className = '',
		id = uid,
		...rest
	}: Props = $props();
</script>

<div class={['flex items-start gap-2.5', className]}>
	<input
		{id}
		type="checkbox"
		bind:checked
		aria-describedby={description ? `${id}-description` : undefined}
		class="mt-0.5 size-4 rounded border-border text-primary focus:ring-primary disabled:opacity-50"
		{...rest}
	/>
	<div class="flex flex-col">
		<label for={id} class="text-sm text-foreground">{label}</label>
		{#if description}
			<p id="{id}-description" class="text-xs text-secondary">{description}</p>
		{/if}
	</div>
</div>
