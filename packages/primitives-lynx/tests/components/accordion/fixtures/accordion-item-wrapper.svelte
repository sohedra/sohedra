<!-- An accordion item around a part of its own. -->
<script lang="ts">
	import { Accordion } from "../../../../src/index.js";
	import type { ConformanceWrapperProps } from "../../../conformance/conformance-part.js";

	let { children: part, stateProps }: ConformanceWrapperProps = $props();
</script>

<Accordion.Root {...stateProps}>
	<Accordion.Item value="one">{@render part()}</Accordion.Item>
</Accordion.Root>
