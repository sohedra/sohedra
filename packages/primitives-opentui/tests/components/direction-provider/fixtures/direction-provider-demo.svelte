<!-- A DirectionProvider of `direction` around a probe of it, which a press turns left to right. -->
<script lang="ts">
	import {
		DirectionProvider,
		type TextDirection,
	} from "../../../../src/components/direction-provider/index.js";
	import DirectionProviderProbe from "./direction-provider-probe.svelte";

	let { direction }: { direction?: TextDirection } = $props();
</script>

<box onMouseDown={() => (direction = "ltr")}>
	<DirectionProvider {direction}>
		<DirectionProviderProbe />
	</DirectionProvider>
</box>
