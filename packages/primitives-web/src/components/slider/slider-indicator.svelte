<!--
  @component
  Visualizes the current value of the slider. Renders a `<div>` element.
-->
<script lang="ts">
	import { valueToPercent } from "@sohedra/primitives-core/foundation/number";

	import { Part } from "../../foundation/kernel/index.js";
	import { SLIDER_INDICATOR_ATTRIBUTE, sliderStateMapping } from "./slider-attributes.js";
	import { SliderRootContext } from "./slider-context.js";
	import { indicatorStyle } from "./slider-styles.js";
	import type { SliderIndicatorProps } from "./slider-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: SliderIndicatorProps = $props();

	// 2. Store and context
	const slider = SliderRootContext.get("Slider.Indicator");

	// 4. Own wiring
	// From the start (or the first thumb of a range) to the last thumb; inset thumbs place it.
	const placement = $derived.by(() => {
		const { values, min, max, inset } = slider;
		const [start, end] = slider.indicatorPosition;
		return indicatorStyle(
			slider.vertical,
			values.length > 1,
			inset,
			inset ? start : valueToPercent(values[0]!, min, max),
			inset ? end : valueToPercent(values[values.length - 1]!, min, max),
		);
	});
	// The server's script finds the indicator by this marker.
	const marker = $derived(
		slider.renderBeforeHydration ? { [SLIDER_INDICATOR_ATTRIBUTE]: "" } : undefined,
	);
</script>

<Part
	tag="div"
	bind:ref
	state={slider.state}
	attrs={sliderStateMapping}
	{...marker}
	style={placement}
	user={rest}
/>
