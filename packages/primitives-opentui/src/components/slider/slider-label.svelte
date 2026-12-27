<!--
  @component
  A label for the slider: a press on it focuses the slider's only thumb. Renders a `<box>` element.
-->
<script lang="ts">
	import type { MouseEvent } from "@opentui/core";

	import { Part, usePlatform } from "../../foundation/kernel/index.js";
	import { SliderRootContext } from "./slider-context.js";
	import type { SliderLabelProps } from "./slider-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: SliderLabelProps = $props();

	// 2. Store and context
	const slider = SliderRootContext.get("Slider.Label");

	// 4. Own wiring
	const platform = usePlatform();
	function onMouseDown(event: MouseEvent) {
		if (event.button !== 0) return;
		const [thumb, ...others] = slider.thumbs.elements;
		if (thumb && others.length === 0) platform.focus.focus(thumb);
		// Else OpenTUI puts focus on what is around the label, a scrollbox say.
		event.preventDefault();
	}
</script>

<Part bind:ref state={slider.state} {onMouseDown} user={rest} />
