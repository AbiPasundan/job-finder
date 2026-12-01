<script lang="ts" module>
	/** Up to two upper-case initials, e.g. "Jane Doe" → "JD"; empty for a blank name. */
	export function getInitials(name: string): string {
		return name
			.trim()
			.split(/\s+/)
			.slice(0, 2)
			.map((part) => part.charAt(0).toUpperCase())
			.join('');
	}
</script>

<script lang="ts">
	import User from '@lucide/svelte/icons/user';

	interface Props {
		name: string;
		/** `circle` for people, `square` for companies. */
		shape?: 'circle' | 'square';
		size?: 'sm' | 'md' | 'lg';
		class?: string;
	}

	let { name, shape = 'circle', size = 'md', class: className = '' }: Props = $props();

	const SIZE_CLASSES = { sm: 'size-8 text-xs', md: 'size-10 text-sm', lg: 'size-14 text-lg' };

	let initials = $derived(getInitials(name));
</script>

<span
	aria-hidden="true"
	class={[
		'inline-flex shrink-0 items-center justify-center border border-border bg-primary-soft font-bold text-primary-strong',
		shape === 'circle' ? 'rounded-full' : 'rounded-control',
		SIZE_CLASSES[size],
		className
	]}
>
	{#if initials}{initials}{:else}<User size={size === 'sm' ? 16 : 20} />{/if}
</span>
