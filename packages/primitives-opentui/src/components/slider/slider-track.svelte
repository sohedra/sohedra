<!--
  @component
  Contains the slider indicator and represents the entire range of the slider. Renders a `<box>`
  element.
-->
<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { SliderRootContext } from "./slider-context.js";
	import type { SliderTrackProps } from "./slider-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: SliderTrackProps = $props();

	// 2. Store and context
	const slider = SliderRootContext.get("Slider.Track");
</script>

<Part bind:ref state={slider.state} user={rest} />
