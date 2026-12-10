<!-- A meter as a page renders it, with every part: labelled "Storage used", 40 by default. -->
<script lang="ts">
	import { Meter } from "#lib/components/meter/index.js";

	let { value = 40 }: { value?: number } = $props();
</script>

<Meter.Root {value}>
	<Meter.Label>Storage used</Meter.Label>
	<Meter.Value />
	<Meter.Track>
		<Meter.Indicator />
	</Meter.Track>
</Meter.Root>
