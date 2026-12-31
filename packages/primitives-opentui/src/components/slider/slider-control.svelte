<!--
  @component
  The clickable, interactive part of the slider. Renders a `<box>` element.
-->
<script lang="ts">
	import type { MouseEvent } from "@opentui/core";
	import { REASONS, watch, type Point } from "@sohedra/primitives-core/foundation/kernel";
	import { elementOf, useRenderer } from "@sohedra/svelte-opentui";
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

	import {
		captureMouse,
		isPressPrevented,
		Part,
		usePlatform,
	} from "../../foundation/kernel/index.js";
	import { SliderRootContext } from "./slider-context.js";
	import { measureThumbs, measureTrack } from "./slider-measure.js";
	import type { SliderControlProps } from "./slider-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: SliderControlProps = $props();

	// 2. Store and context
	const slider = SliderRootContext.get("Slider.Control");
	const drag = slider.drag;

	// 4. Own wiring
	const platform = usePlatform();
	const renderer = useRenderer();
	let pressing = false;

	/** The middle of the cell the mouse is in. */
	const pointOf = (event: MouseEvent): Point => ({ x: event.x + 0.5, y: event.y + 0.5 });
	const isDisabled = (index: number) => slider.thumbs.facts(index)?.disabled ?? false;

	function focusThumb(index: number) {
		const thumb = slider.thumbs.elementAt(index);
		if (thumb) {
			platform.focus.focus(thumb);
		}
	}

	function onMouseDown(event: MouseEvent) {
		const control = slider.controlElement;
		if (event.button !== 0 || isPressPrevented(event) || !control || slider.disabled) return;
		const { elements } = slider.thumbs;
		const target = elementOf(event.target);
		const grabbed = elements.findIndex((thumb) => thumb.contains(target));
		if (isDisabled(grabbed)) return;

		const point = pointOf(event);
		const thumbs = measureThumbs(elements, slider.vertical, isDisabled);
		const thumb = thumbs[grabbed];
		if (thumb) {
			drag.pressThumb(grabbed, (slider.vertical ? point.y : point.x) - thumb.midpoint);
		}
		const pressed = drag.press({ point, kind: "pointer", track: measureTrack(control), thumbs });
		if (!pressed) return;
		// Else OpenTUI puts focus on what is around the slider, a scrollbox say.
		event.preventDefault();
		captureMouse(renderer, event);
		pressing = true;
		const { proposal } = pressed;
		focusThumb(proposal.thumbIndex);
		if (pressed.jump) {
			drag.apply(proposal, REASONS.trackPress, event);
		}
	}

	function onMouseDrag(event: MouseEvent) {
		const control = slider.controlElement;
		if (!pressing || !control) return;
		const proposal = drag.move({ point: pointOf(event), track: measureTrack(control) }, event);
		if (proposal?.didSwap) {
			focusThumb(proposal.thumbIndex);
		}
	}

	function onMouseUp(event: MouseEvent) {
		if (!pressing) return;
		drag.end(event);
		stop();
	}

	function stop() {
		pressing = false;
		drag.stop();
	}

	const attachControl = (element: OpenTUIElement) => {
		const release = slider.setControlElement(element);
		// A press stops when the slider is disabled.
		watch(
			() => slider.disabled,
			(disabled) => {
				if (disabled) {
					stop();
				}
			},
		);
		return () => {
			release();
			stop();
		};
	};
</script>

<Part
	bind:ref
	state={slider.state}
	{onMouseDown}
	{onMouseDrag}
	{onMouseUp}
	{@attach attachControl}
	user={rest}
/>
