<script lang="ts">
	import CircleAlert from '@lucide/svelte/icons/circle-alert';
	import Button from '../button/Button.svelte';

	interface Props {
		title?: string;
		message: string;
		retryLabel?: string;
		onretry?: () => void;
		class?: string;
	}

	let {
		title = 'Something went wrong',
		message,
		retryLabel = 'Try again',
		onretry,
		class: className = ''
	}: Props = $props();
</script>

<div
	role="alert"
	class={['flex flex-col items-center justify-center px-6 py-12 text-center', className]}
>
	<span
		class="mb-4 inline-flex size-12 items-center justify-center rounded-full bg-destructive-soft text-destructive"
	>
		<CircleAlert size={22} aria-hidden="true" />
	</span>
	<h2 class="text-base font-semibold text-foreground">{title}</h2>
	<p class="mt-1 max-w-md text-sm text-muted">{message}</p>
	{#if onretry}
		<div class="mt-5">
			<Button variant="outline" onclick={onretry}>{retryLabel}</Button>
		</div>
	{/if}
</div>
