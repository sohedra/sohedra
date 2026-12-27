<!--
  @component
  Visualizes the current value of the slider. Renders a `<view>` element.
-->
<script lang="ts">
	import { valueToPercent } from "@sohedra/primitives-core/foundation/number";

	import { Part } from "../../foundation/kernel/index.js";
	import { sliderStateMapping } from "./slider-attributes.js";
	import { SliderRootContext } from "./slider-context.js";
	import { indicatorStyle } from "./slider-styles.js";
	import type { SliderIndicatorProps } from "./slider-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: SliderIndicatorProps = $props();

	// 2. Store and context
	const slider = SliderRootContext.get("Slider.Indicator");

	// 4. Own wiring
	// From the start (or the first thumb of a range) to the last thumb.
	const ends = $derived.by(() => {
		const { values, min, max } = slider;
		const from = values.length > 1 ? valueToPercent(values[0]!, min, max) : 0;
		return { from, to: valueToPercent(values[values.length - 1]!, min, max) };
	});
</script>

<Part
	bind:ref
	state={slider.state}
	attrs={sliderStateMapping}
	style={indicatorStyle(slider.vertical, slider.rtl, ends.from, ends.to)}
	user={rest}
/>
