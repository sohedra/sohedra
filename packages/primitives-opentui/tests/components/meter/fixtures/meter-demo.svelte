<!-- A meter twenty cells wide with all its parts, and the props a test sets. -->
<script lang="ts">
	import { Meter, type MeterRootProps } from "../../../../src/index.js";

	let props: MeterRootProps = $props();
</script>

<Meter.Root width={20} {...props}>
	<Meter.Label><text>Upload</text></Meter.Label>
	<Meter.Track height={1}>
		<Meter.Indicator id="indicator" />
	</Meter.Track>
	<Meter.Value />
</Meter.Root>
