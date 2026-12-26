<!-- A meter twenty px wide with all its parts, and the props a test sets. -->
<script lang="ts">
	import { Meter, type MeterRootProps } from "../../../../src/index.js";

	let props: MeterRootProps = $props();
</script>

<Meter.Root data-testid="root" {...props}>
	<Meter.Label data-testid="label"><text>Upload</text></Meter.Label>
	<Meter.Track data-testid="track">
		<Meter.Indicator data-testid="indicator" />
	</Meter.Track>
	<Meter.Value data-testid="value" />
</Meter.Root>
