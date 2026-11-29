<!-- A progress bar as a page renders it, with every part: labelled "Uploading", 40 by default. -->
<script lang="ts">
	import { Progress } from "#lib/components/progress/index.js";

	let { value = 40 }: { value?: number | null } = $props();
</script>

<Progress.Root {value}>
	<Progress.Label>Uploading</Progress.Label>
	<Progress.Value />
	<Progress.Track>
		<Progress.Indicator />
	</Progress.Track>
</Progress.Root>
