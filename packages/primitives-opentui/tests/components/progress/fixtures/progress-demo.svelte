<!-- A progress twenty cells wide with all its parts, and the props a test sets. -->
<script lang="ts">
	import { Progress, type ProgressRootProps } from "../../../../src/index.js";

	let props: ProgressRootProps = $props();
</script>

<Progress.Root width={20} {...props}>
	<Progress.Label><text>Upload</text></Progress.Label>
	<Progress.Track height={1}>
		<Progress.Indicator id="indicator" />
	</Progress.Track>
	<Progress.Value />
</Progress.Root>
