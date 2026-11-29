<!-- The Accordion.Root an Accordion.Item is placed within for the conformance suite. -->
<script lang="ts">
	import type { ConformanceWrapperProps } from "../../../conformance/conformance-setup.js";
	import AccordionWrapper from "./accordion-wrapper.svelte";

	let { children, partProps }: ConformanceWrapperProps = $props();
</script>

<AccordionWrapper {partProps} root>{@render children()}</AccordionWrapper>
