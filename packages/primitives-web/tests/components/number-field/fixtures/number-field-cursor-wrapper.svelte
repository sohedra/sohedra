<!--
  Where a conformance ScrubAreaCursor is placed: a Root (disabled as the part's props say) and a
  ScrubArea whose context number-field-scrubbing.svelte replaces with one that scrubs.
-->
<script lang="ts">
	import { NumberField } from "#lib/components/number-field/index.js";

	import type { ConformanceWrapperProps } from "../../../conformance/conformance-setup.js";
	import NumberFieldScrubbing from "./number-field-scrubbing.svelte";

	let { children, partProps }: ConformanceWrapperProps = $props();
</script>

<NumberField.Root disabled={partProps.disabled === true}>
	<NumberField.ScrubArea>
		<NumberFieldScrubbing>{@render children()}</NumberFieldScrubbing>
	</NumberField.ScrubArea>
</NumberField.Root>
