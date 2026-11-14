<script lang="ts">
	interface Props {
		label: string;
		checked?: boolean;
		disabled?: boolean;
		hideLabel?: boolean;
		onchange?: (checked: boolean) => void;
		class?: string;
	}

	let {
		label,
		checked = $bindable(false),
		disabled = false,
		hideLabel = false,
		onchange,
		class: className = ''
	}: Props = $props();

	function toggle() {
		checked = !checked;
		onchange?.(checked);
	}
</script>

<button
	type="button"
	role="switch"
	aria-checked={checked}
	aria-label={hideLabel ? label : undefined}
	{disabled}
	onclick={toggle}
	class={[
		'inline-flex items-center gap-2.5 text-sm text-foreground disabled:cursor-not-allowed disabled:opacity-50',
		className
	]}
>
	<span
		class={[
			'relative inline-block h-5 w-9 shrink-0 rounded-full transition-colors',
			checked ? 'bg-primary' : 'bg-border'
		]}
	>
		<span
			class={[
				'absolute top-0.5 left-0.5 size-4 rounded-full bg-white shadow-sm transition-transform',
				checked && 'translate-x-4'
			]}
		></span>
	</span>
	{#if !hideLabel}<span>{label}</span>{/if}
</button>
