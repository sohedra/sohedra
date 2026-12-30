<!--
  @component
  Visualizes the position of the value along the range. Renders a `<box>` element.
-->
<script lang="ts">
	import { Part, useDirection } from "../../foundation/kernel/index.js";
	import { MeterRootContext } from "./meter-context.js";
	import type { MeterIndicatorProps } from "./meter-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: MeterIndicatorProps = $props();

	// 2. Store and context
	const meter = MeterRootContext.get("Meter.Indicator");
	const direction = useDirection();
</script>

<!--
  It fills from where a line of text starts. Hidden at zero, where OpenTUI still draws what is in it.
-->
<Part
	bind:ref
	state={meter.state}
	width={`${meter.percentageValue}%`}
	height="100%"
	alignSelf={direction.current === "rtl" ? "flex-end" : "auto"}
	user={rest}
	hidden={meter.percentageValue === 0}
/>
