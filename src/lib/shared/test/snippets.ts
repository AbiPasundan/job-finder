import { createRawSnippet, type Snippet } from 'svelte';

/** A snippet that renders plain text, for passing `children` to components in tests. */
export function textSnippet(text: string): Snippet {
	return createRawSnippet(() => ({ render: () => `<span>${text}</span>` }));
}
