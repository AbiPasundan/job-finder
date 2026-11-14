<script lang="ts">
	import CircleAlert from '@lucide/svelte/icons/circle-alert';
	import CircleCheck from '@lucide/svelte/icons/circle-check';
	import Info from '@lucide/svelte/icons/info';
	import X from '@lucide/svelte/icons/x';
	import { dismissToast, toasts, type ToastVariant } from './toast.svelte';

	const ICONS = { success: CircleCheck, error: CircleAlert, info: Info };
	const ICON_CLASSES: Record<ToastVariant, string> = {
		success: 'text-success',
		error: 'text-destructive',
		info: 'text-info'
	};
</script>

<div
	aria-live="polite"
	class="pointer-events-none fixed right-4 bottom-4 z-50 flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2"
>
	{#each toasts as item (item.id)}
		{@const Icon = ICONS[item.variant]}
		<div
			role={item.variant === 'error' ? 'alert' : 'status'}
			class="pointer-events-auto flex items-start gap-3 rounded-control border border-border bg-surface p-3 text-sm shadow-overlay"
		>
			<Icon size={18} class={['mt-0.5 shrink-0', ICON_CLASSES[item.variant]]} aria-hidden="true" />
			<p class="min-w-0 flex-1 text-foreground">{item.message}</p>
			<button
				type="button"
				aria-label="Dismiss notification"
				onclick={() => dismissToast(item.id)}
				class="rounded p-0.5 text-muted hover:bg-subtle hover:text-foreground"
			>
				<X size={16} aria-hidden="true" />
			</button>
		</div>
	{/each}
</div>
