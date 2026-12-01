<script lang="ts">
	import { page } from '$app/state';
	import { JobDetailsPage } from '#pages/job-details';
</script>

{#key page.params.id}
	<JobDetailsPage jobId={page.params.id ?? ''} />
{/key}
