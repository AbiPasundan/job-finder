<script lang="ts">
	import { page } from '$app/state';
	import { ErrorPage } from '#app';
</script>

<ErrorPage status={page.status} />
