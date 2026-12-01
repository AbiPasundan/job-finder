<script lang="ts">
	import LoaderCircle from '@lucide/svelte/icons/loader-circle';

	interface Props {
		size?: number;
		class?: string;
	}

	let { size = 16, class: className = '' }: Props = $props();
</script>

<LoaderCircle {size} class={['animate-spin', className]} aria-hidden="true" />
