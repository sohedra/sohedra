<!--
  @component
  Contains the meter indicator and represents the entire range of the meter. Renders a `<div>`
  element.
-->
<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { MeterRootContext } from "./meter-context.js";
	import type { MeterTrackProps } from "./meter-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: MeterTrackProps = $props();

	// 2. Store and context
	const meter = MeterRootContext.get("Meter.Track");
</script>

<Part tag="div" bind:ref state={meter.state} user={rest} />
