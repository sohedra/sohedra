<!--
  @component
  Visualizes the position of the value along the range. Renders a `<div>` element.
-->
<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { MeterRootContext } from "./meter-context.js";
	import type { MeterIndicatorProps } from "./meter-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: MeterIndicatorProps = $props();

	// 2. Store and context
	const meter = MeterRootContext.get("Meter.Indicator");
</script>

<Part
	tag="div"
	bind:ref
	state={meter.state}
	style="inset-inline-start: 0px; height: inherit; width: {meter.percentageValue}%"
	user={rest}
/>
