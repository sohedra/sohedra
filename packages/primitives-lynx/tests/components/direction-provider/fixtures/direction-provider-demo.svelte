<!-- The canonical DirectionProvider: a DirectionProvider of `direction` around a probe of it. -->
<script lang="ts">
	import {
		DirectionProvider,
		type TextDirection,
	} from "../../../../src/components/direction-provider/index.js";
	import DirectionProviderProbe from "./direction-provider-probe.svelte";

	let { direction }: { direction?: TextDirection } = $props();
</script>

<DirectionProvider {direction}>
	<DirectionProviderProbe />
</DirectionProvider>
