<!--
  @component
  Visualizes the position of the value along the range. Renders a `<view>` element.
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
	bind:ref
	state={meter.state}
	style={`width: ${meter.percentageValue}%; height: 100%`}
	user={rest}
/>
