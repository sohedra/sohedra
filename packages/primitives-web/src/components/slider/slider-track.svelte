<!--
  @component
  Contains the slider indicator and represents the entire range of the slider. Renders a `<div>`
  element.
-->
<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { sliderStateMapping } from "./slider-attributes.js";
	import { SliderRootContext } from "./slider-context.js";
	import type { SliderTrackProps } from "./slider-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: SliderTrackProps = $props();

	// 2. Store and context
	const slider = SliderRootContext.get("Slider.Track");
</script>

<Part
	tag="div"
	bind:ref
	state={slider.state}
	attrs={sliderStateMapping}
	style="position: relative"
	user={rest}
/>
