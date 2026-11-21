<script lang="ts">
	import Spinner from '../spinner/Spinner.svelte';

	interface Props {
		label?: string;
		class?: string;
	}

	let { label = 'Loading…', class: className = '' }: Props = $props();
</script>

<div
	role="status"
	class={[
		'flex flex-col items-center justify-center gap-3 py-12 text-sm text-secondary',
		className
	]}
>
	<Spinner size={22} />
	<span>{label}</span>
</div>
