<!--
  @component
  An interactive area where the user can press and drag to change the field value. Renders a `<view>`
  element.
-->
<script lang="ts">
	import { watch } from "@sohedra/primitives-core/foundation/kernel";
	import { NumberFieldScrubAreaStore } from "@sohedra/primitives-core/number-field";
	import type { LynxMouseEvent, LynxTouchEvent } from "@sohedra/svelte-lynx";

	import { isPhone, lynxPlatform, Part, type LynxTypes } from "../../foundation/kernel/index.js";
	import { SLIDE_ANGLES, takePress, useMousePress } from "../../foundation/press/index.js";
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
	const placeOf = (event: LynxTouchEvent | LynxMouseEvent) => {
		const at = "touches" in event ? (event.touches[0] ?? event.changedTouches[0]) : event;
		// Whole pixels: a part of one would step by a part of a step.
		return { x: Math.round(at?.pageX ?? 0), y: Math.round(at?.pageY ?? 0) };
	};
	function ontouchstart(event: LynxTouchEvent) {
		last = placeOf(event);
		if (scrub.start(true)) {
			takePress(event);
		}
	}
	function move(event: LynxTouchEvent | LynxMouseEvent) {
		const next = placeOf(event);
		scrub.move(next.x - last.x, next.y - last.y, {}, event);
		last = next;
	}
	function end(event: LynxTouchEvent | LynxMouseEvent) {
		if (scrub.pressed) {
			scrub.end(event);
		}
	}
	const mouse = useMousePress({
		start(event) {
			last = placeOf(event);
			// The keys go on from there.
			if (scrub.start(false) && numberField.input) {
				lynxPlatform.focus.focus(numberField.input);
			}
		},
		move,
		end,
	});
	// A scrub ends without a commit when the field is disabled or read-only.
	watch(
		() => numberField.interactive,
		(interactive) => {
			if (!interactive) {
				scrub.abort();
			}
		},
	);
	// An area that goes mid-scrub stops without a commit: no release will come.
	$effect(() => () => void scrub.abort());
</script>

<Part
	bind:ref
	state={numberField.state}
	attrs={numberFieldStateMapping}
	consume-slide-event={SLIDE_ANGLES[scrub.direction]}
	ignore-focus={isPhone() ? undefined : true}
	{ontouchstart}
	ontouchmove={move}
	ontouchend={end}
	ontouchcancel={end}
	{...mouse}
	user={rest}
/>
