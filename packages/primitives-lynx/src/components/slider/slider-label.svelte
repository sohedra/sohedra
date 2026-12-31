<!--
  @component
  A label for the slider: a press on it focuses the slider's only thumb. Renders a `<view>` element.
-->
<script lang="ts">
	import type { LynxTouchEvent } from "@sohedra/svelte-lynx";

	import { isOnPressable } from "../../foundation/button/index.js";
	import { isPhone, lynxPlatform, Part } from "../../foundation/kernel/index.js";
	import { sliderStateMapping } from "./slider-attributes.js";
	import { SliderRootContext } from "./slider-context.js";
	import type { SliderLabelProps } from "./slider-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: SliderLabelProps = $props();

	// 2. Store and context
	const slider = SliderRootContext.get("Slider.Label");

	// 4. Own wiring
	function ontap(event: LynxTouchEvent) {
		// A press on a button in the label is that button's own.
		if (isOnPressable(event.currentTarget, event.target)) return;
		const [thumb, ...others] = slider.thumbs.elements;
		// A phone focuses no view.
		if (thumb && others.length === 0 && !isPhone()) {
			lynxPlatform.focus.focus(thumb);
		}
	}
</script>

<Part bind:ref state={slider.state} attrs={sliderStateMapping} {ontap} user={rest} />
