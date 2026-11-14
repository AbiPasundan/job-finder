<script lang="ts">
	import User from '@lucide/svelte/icons/user';

	interface Props {
		name: string;
		size?: 'sm' | 'md';
		class?: string;
	}

	let { name, size = 'md', class: className = '' }: Props = $props();

	let initials = $derived(
		name
			.trim()
			.split(/\s+/)
			.slice(0, 2)
			.map((part) => part.charAt(0).toUpperCase())
			.join('')
	);
</script>

<span
	aria-hidden="true"
	class={[
		'inline-flex shrink-0 items-center justify-center rounded-full bg-primary-soft font-semibold text-primary',
		size === 'sm' ? 'size-8 text-xs' : 'size-10 text-sm',
		className
	]}
>
	{#if initials}{initials}{:else}<User size={size === 'sm' ? 16 : 20} />{/if}
</span>
