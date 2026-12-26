<!--
  @component
  Visualizes the position of the value along the range. Renders a `<box>` element.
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

<!-- Hidden at zero, which OpenTUI would draw one cell wide. -->
<Part
	bind:ref
	state={meter.state}
	width={`${meter.percentageValue}%`}
	height="100%"
	user={rest}
	hidden={meter.percentageValue === 0}
/>
