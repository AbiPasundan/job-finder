<script lang="ts">
	interface Props {
		/** 0–100. */
		value: number;
		label: string;
		class?: string;
		barClass?: string;
	}

	let { value, label, class: className = '', barClass = 'bg-primary' }: Props = $props();

	let clamped = $derived(Math.min(100, Math.max(0, value)));
</script>

<div
	role="progressbar"
	aria-label={label}
	aria-valuemin={0}
	aria-valuemax={100}
	aria-valuenow={Math.round(clamped)}
	class={['h-1.5 w-full overflow-hidden rounded-full bg-primary-soft', className]}
>
	<div class={['h-full rounded-full', barClass]} style:width="{clamped}%"></div>
</div>
