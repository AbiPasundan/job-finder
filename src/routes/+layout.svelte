<script lang="ts">
	import { AppLayout } from '#app';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<AppLayout>
	{@render children()}
</AppLayout>
