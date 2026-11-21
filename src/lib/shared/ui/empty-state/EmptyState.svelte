<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { IconComponent } from '../../types';

	interface Props {
		title: string;
		description?: string;
		icon?: IconComponent;
		action?: Snippet;
		class?: string;
	}

	let { title, description, icon: Icon, action, class: className = '' }: Props = $props();
</script>

<div class={['flex flex-col items-center justify-center px-6 py-12 text-center', className]}>
	{#if Icon}
		<span
			class="mb-4 inline-flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary-strong"
		>
			<Icon size={22} aria-hidden="true" />
		</span>
	{/if}
	<h2 class="text-base font-semibold text-foreground">{title}</h2>
	{#if description}
		<p class="mt-1 max-w-md text-sm text-secondary">{description}</p>
	{/if}
	{#if action}
		<div class="mt-5">{@render action()}</div>
	{/if}
</div>
