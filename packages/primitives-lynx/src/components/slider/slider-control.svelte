<!--
  @component
  The clickable, interactive part of the slider. Renders a `<view>` element.
-->
<script lang="ts">
	import { REASONS, watch, type Point } from "@sohedra/primitives-core/foundation/kernel";
	import type { MeasuredTrack } from "@sohedra/primitives-core/slider";
	import type { LynxElement, LynxMouseEvent, LynxTouchEvent } from "@sohedra/svelte-lynx";
	import { flushSync } from "svelte";

	import { isPhone, lynxPlatform, Part } from "../../foundation/kernel/index.js";
	import { SLIDE_ANGLES, takePress, useMousePress } from "../../foundation/press/index.js";
	import { sliderStateMapping } from "./slider-attributes.js";
	import { SliderRootContext } from "./slider-context.js";
	import { measureThumbs, measureTrack } from "./slider-measure.js";
	import type { SliderControlProps } from "./slider-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: SliderControlProps = $props();

	// 2. Store and context
	const slider = SliderRootContext.get("Slider.Control");
	const drag = slider.drag;

	// 4. Own wiring
	// The press on the slider. Lynx measures only asynchronously: until the control is measured
	// (`track`), what the finger does waits. A touch's `identifier` changes with every event on Android,
	// so none tells the fingers apart.
	type Press = { track: MeasuredTrack | null; waiting: (() => void)[] };
	let press: Press | null = null;

	/** Where the finger, or the mouse, is. */
	function pointOf(event: LynxTouchEvent | LynxMouseEvent): Point | null {
		const at = "changedTouches" in event ? event.changedTouches[0] : event;
		return at ? { x: at.clientX, y: at.clientY } : null;
	}
	const isDisabled = (index: number) => slider.thumbs.facts(index)?.disabled ?? false;

	function focusThumb(index: number) {
		const thumb = slider.thumbs.elementAt(index);
		if (isPhone()) {
			// A phone focuses no view: the thumb counts as focused while the finger holds it.
			slider.thumbFocused(index, slider.link);
		} else if (thumb) {
			lynxPlatform.focus.focus(thumb);
		}
	}

	async function start(event: LynxTouchEvent | LynxMouseEvent) {
		const point = pointOf(event);
		const control = slider.controlElement;
		if (press || !point || !control || slider.disabled) return;
		const { elements } = slider.thumbs;
		const touched = elements.findIndex((thumb) => thumb.contains(event.target));
		if (isDisabled(touched)) return;

		const current: Press = { track: null, waiting: [] };
		press = current;
		// A drawer around the slider stays where it is.
		takePress(event);
		const measured = await Promise.all([
			measureTrack(control),
			measureThumbs(elements, slider.vertical, isDisabled),
		]).catch(() => null);
		// The slider was disabled, or went, meanwhile.
		if (press !== current) return;
		if (!measured) {
			press = null;
			return;
		}

		const [track, thumbs] = measured;
		const place = slider.vertical ? point.y : point.x;
		// Of thumbs that lie on each other the finger takes the one used last, as if that lay on top. A
		// `z-index` can't put it there: Lynx moves the view elsewhere then, which ends the touch.
		const last = slider.lastUsedThumbIndex;
		const lastThumb = thumbs[last];
		const isOnLast =
			lastThumb &&
			!lastThumb.disabled &&
			Math.abs(place - lastThumb.midpoint) <= lastThumb.size / 2;
		const grabbed = touched >= 0 && isOnLast ? last : touched;
		const thumb = thumbs[grabbed];
		if (thumb) {
			drag.pressThumb(grabbed, place - thumb.midpoint);
		}
		const pressed = drag.press({ point, kind: "pointer", track, thumbs });
		if (!pressed) {
			press = null;
			return;
		}
		current.track = track;
		const { proposal } = pressed;
		focusThumb(proposal.thumbIndex);
		if (pressed.jump) {
			drag.apply(proposal, REASONS.trackPress, event);
		}
		for (const report of current.waiting) {
			// A finger that went up already ended the press: what came after it is another's.
			if (press !== current) return;
			report();
		}
	}

	/** Runs `report` with where the finger is, once the control is measured. */
	function onFinger(
		event: LynxTouchEvent | LynxMouseEvent,
		report: (track: MeasuredTrack, point: Point) => void,
	) {
		const current = press;
		const point = pointOf(event);
		if (!current || !point) return;
		const run = () => {
			if (current.track) {
				report(current.track, point);
			}
		};
		if (current.track) {
			run();
		} else {
			current.waiting.push(run);
		}
	}

	function move(event: LynxTouchEvent | LynxMouseEvent) {
		onFinger(event, (track, point) => {
			const proposal = drag.move({ point, track }, event);
			if (proposal?.didSwap) {
				focusThumb(proposal.thumbIndex);
			}
		});
	}

	function end(event: LynxTouchEvent | LynxMouseEvent) {
		onFinger(event, () => {
			const index = drag.pressedIndex;
			drag.end(event);
			stop();
			if (!isPhone()) return;
			// The field hears of the new value first: a value it hears of later it validates as the
			// app's own.
			flushSync();
			slider.thumbBlurred(index, slider.link);
		});
	}

	const mouse = useMousePress({ start, move, end });

	function stop() {
		press = null;
		drag.stop();
		// The press held the field's focused state on a phone, where no blur gives it back.
		slider.link.releaseFocus();
	}

	const attachControl = (element: LynxElement) => {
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
	attrs={sliderStateMapping}
	consume-slide-event={SLIDE_ANGLES[slider.orientation]}
	ignore-focus={isPhone() ? undefined : true}
	ontouchstart={start}
	ontouchmove={move}
	ontouchend={end}
	ontouchcancel={end}
	{...mouse}
	{@attach attachControl}
	user={rest}
/>
