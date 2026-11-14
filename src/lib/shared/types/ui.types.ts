import type { Component } from 'svelte';

/** A Lucide icon component (or any SVG icon component with the same basic props). */
export type IconComponent = Component<{
	size?: number | string;
	class?: string;
	'aria-hidden'?: boolean | 'true' | 'false';
}>;
