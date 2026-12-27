<!--
  @component
  A label for the slider: a press on it focuses the slider's only thumb. Renders a `<view>` element.
-->
<script lang="ts">
	import { isPhone, lynxPlatform, Part } from "../../foundation/kernel/index.js";
	import { sliderStateMapping } from "./slider-attributes.js";
	import { SliderRootContext } from "./slider-context.js";
	import type { SliderLabelProps } from "./slider-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: SliderLabelProps = $props();

	// 2. Store and context
	const slider = SliderRootContext.get("Slider.Label");

	// 4. Own wiring
	function ontap() {
		const [thumb, ...others] = slider.thumbs.elements;
		// A phone focuses no view.
		if (thumb && others.length === 0 && !isPhone()) lynxPlatform.focus.focus(thumb);
	}
</script>

<Part bind:ref state={slider.state} attrs={sliderStateMapping} {ontap} user={rest} />
