<!-- The Slider.Root a part's conformance setup places the part within. -->
<script lang="ts">
	import { Slider } from "#lib/components/slider/index.js";

	import type { ConformanceWrapperProps } from "../../../conformance/conformance-setup.js";

	let { children }: ConformanceWrapperProps = $props();
</script>

<Slider.Root defaultValue={50}>{@render children()}</Slider.Root>
