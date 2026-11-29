<!--
  The Meter.Root a part under the conformance suite is placed within: the suite renders the part
  itself, as the wrapper's child, which the demo can't take.
-->
<script lang="ts">
	import { Meter } from "#lib/components/meter/index.js";

	import type { ConformanceWrapperProps } from "../../../conformance/conformance-setup.js";

	let { children }: ConformanceWrapperProps = $props();
</script>

<Meter.Root value={30}>{@render children()}</Meter.Root>
