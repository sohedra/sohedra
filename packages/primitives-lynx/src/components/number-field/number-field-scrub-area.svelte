<!--
  @component
  An interactive area where the user can press and drag to change the field value. Renders a `<view>`
  element.
-->
<script lang="ts">
	import { watch } from "@sohedra/primitives-core/foundation/kernel";
	import { NumberFieldScrubAreaStore } from "@sohedra/primitives-core/number-field";
	import type { LynxTouchEvent } from "@sohedra/svelte-lynx";

	import { Part, type LynxTypes } from "../../foundation/kernel/index.js";
	import { numberFieldStateMapping } from "./number-field-attributes.js";
	import { NumberFieldRootContext } from "./number-field-context.js";
	import type { NumberFieldScrubAreaProps } from "./number-field-types.js";

	// 1. Props
	let {
		direction,
		pixelSensitivity,
		ref = $bindable(null),
		...rest
	}: NumberFieldScrubAreaProps = $props();

	// 2. Store and context
	const numberField = NumberFieldRootContext.get("NumberField.ScrubArea");
	const scrub = new NumberFieldScrubAreaStore<LynxTypes>(() => ({ direction, pixelSensitivity }), {
		root: numberField,
	});

	// 4. Own wiring
	let last = { x: 0, y: 0 };
	/** The angles of a slide the area keeps from a scroll-view around it, on its own axis. */
	const SLIDES: Record<"horizontal" | "vertical", [number, number][]> = {
		horizontal: [
			[-45, 45],
			[135, 180],
			[-180, -135],
		],
		vertical: [
			[45, 135],
			[-135, -45],
		],
	};
	const placeOf = ({ touches, changedTouches }: LynxTouchEvent) => {
		const touch = touches[0] ?? changedTouches[0];
		// Whole pixels: a part of one would step by a part of a step.
		return { x: Math.round(touch?.pageX ?? 0), y: Math.round(touch?.pageY ?? 0) };
	};
	function ontouchstart(event: LynxTouchEvent) {
		last = placeOf(event);
		scrub.start(true);
	}
	function ontouchmove(event: LynxTouchEvent) {
		const next = placeOf(event);
		scrub.move(next.x - last.x, next.y - last.y, {}, event);
		last = next;
	}
	function ontouchend(event: LynxTouchEvent) {
		if (scrub.pressed) scrub.end(event);
	}
	// A scrub ends without a commit when the field is disabled or read-only.
	watch(
		() => numberField.interactive,
		(interactive) => {
			if (!interactive) scrub.abort();
		},
	);
	// An area that goes mid-scrub stops without a commit: no release will come.
	$effect(() => () => void scrub.abort());
</script>

<Part
	bind:ref
	state={numberField.state}
	attrs={numberFieldStateMapping}
	consume-slide-event={SLIDES[scrub.direction]}
	{ontouchstart}
	{ontouchmove}
	{ontouchend}
	ontouchcancel={ontouchend}
	user={rest}
/>
