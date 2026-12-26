<!-- A progress twenty px wide with all its parts, and the props a test sets. -->
<script lang="ts">
	import { Progress, type ProgressRootProps } from "../../../../src/index.js";

	let props: ProgressRootProps = $props();
</script>

<Progress.Root data-testid="root" {...props}>
	<Progress.Label data-testid="label"><text>Upload</text></Progress.Label>
	<Progress.Track data-testid="track">
		<Progress.Indicator data-testid="indicator" />
	</Progress.Track>
	<Progress.Value data-testid="value" />
</Progress.Root>
