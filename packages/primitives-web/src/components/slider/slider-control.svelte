<!--
  @component
  The clickable, interactive part of the slider. Renders a `<div>` element.
-->
<script module lang="ts">
	import type { Point } from "@sohedra/primitives-core/foundation/kernel";

	function parseSize(value: string | null | undefined): number {
		const parsed = value != null ? parseFloat(value) : 0;
		return Number.isNaN(parsed) ? 0 : parsed;
	}

	/** The pointer of a pointer event, or of the tracked finger of a touch event (`null`: another). */
	function getFingerPoint(event: TouchEvent | PointerEvent, touchId: number | null): Point | null {
		if (touchId != null && "changedTouches" in event) {
			for (let i = 0; i < event.changedTouches.length; i += 1) {
				const touch = event.changedTouches[i]!;
				if (touch.identifier === touchId) {
					return { x: touch.clientX, y: touch.clientY };
				}
			}
			return null;
		}
		return { x: (event as PointerEvent).clientX, y: (event as PointerEvent).clientY };
	}
</script>

<script lang="ts">
	import { REASONS, watch } from "@sohedra/primitives-core/foundation/kernel";
	import { isTouchLikePointerType } from "@sohedra/primitives-core/foundation/press";
	import type { MeasuredTrack, SliderProposal, SliderPress } from "@sohedra/primitives-core/slider";
	import type { Attachment } from "svelte/attachments";
	import type { PointerEventHandler } from "svelte/elements";
	import { on } from "svelte/events";

	import {
		activeElement,
		attachmentProps,
		changePointerCapture,
		contains,
		getTarget,
		isElement,
		ownerDocument,
		ownerWindow,
		Part,
		webScheduler,
	} from "../../foundation/kernel/index.js";
	import { SLIDER_CONTROL_ATTRIBUTE, sliderStateMapping } from "./slider-attributes.js";
	import { SliderRootContext } from "./slider-context.js";
	import { focusThumbInput, measureThumbs, thumbInput } from "./slider-thumb-elements.js";
	import type { SliderControlProps } from "./slider-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: SliderControlProps = $props();

	// 2. Store and context
	const slider = SliderRootContext.get("Slider.Control");
	const drag = slider.drag;

	// 4. Own wiring
	// A press on the control (pointer, or touch where the browser cancels the pointer to pan) drives
	// the closest thumb and captures the pointer; every move until the release changes the value,
	// and the release commits it.

	// The element and its computed style, the finger of a touch session, whether `pointerdown`
	// started the gesture (the `touchstart` after it doesn't restart it), and a deferred focus.
	let control: HTMLElement | null = null;
	let styles: CSSStyleDeclaration | null = null;
	let touchId: number | null = null;
	let pointerGesture = false;
	let cancelFocusFrame: (() => void) | null = null;

	/** The control as a track: its box and the border and padding at both ends. */
	function measureTrack(): MeasuredTrack | null {
		if (!control) {
			return null;
		}
		const rect = control.getBoundingClientRect();
		const vertical = slider.vertical;
		const start = vertical ? "Top" : "InlineStart";
		const end = vertical ? "Bottom" : "InlineEnd";
		return {
			rect: { x: rect.left, y: rect.top, width: rect.width, height: rect.height },
			startPadding: styles
				? parseSize(styles[`border${start}Width`]) + parseSize(styles[`padding${start}`])
				: 0,
			endPadding: styles
				? parseSize(styles[`border${end}Width`]) + parseSize(styles[`padding${end}`])
				: 0,
		};
	}

	function isTargetDisabledThumb(target: EventTarget | null): boolean {
		if (!isElement(target)) {
			return false;
		}
		return slider.thumbs.elements.some(
			(thumb) =>
				isElement(thumb) &&
				contains(thumb, target) &&
				thumbInput(thumb as HTMLElement)?.disabled === true,
		);
	}

	/** Starts a gesture at `point`, with the control, the thumbs and the focus as measured. */
	function press(point: Point, kind: "pointer" | "touch"): SliderPress | null {
		return drag.press({
			point,
			kind,
			track: measureTrack(),
			thumbs: measureThumbs(slider.thumbs.elements as Element[], slider.vertical),
			thumbFocused: (index) =>
				contains(
					slider.thumbs.elementAt(index) as Element | null,
					activeElement(ownerDocument(control)),
				),
		});
	}

	/** Moves focus to the pressed thumb as the press asks (a pointer's waits a frame). */
	function focusPressedThumb(pressed: SliderPress) {
		const index = pressed.proposal.thumbIndex;
		if (pressed.focus === "now") {
			focusThumb(index);
		} else if (pressed.focus === "next-frame") {
			cancelFocusFrame?.();
			cancelFocusFrame = webScheduler.frame(() => {
				cancelFocusFrame = null;
				focusThumb(index);
			});
		}
	}

	function focusThumb(index: number) {
		focusThumbInput(slider.thumbs.elementAt(index) as HTMLElement | null);
	}

	/** Applies a pointer's value; an applied swap moves focus to the thumb now driven. */
	function applyProposal(
		proposal: SliderProposal,
		reason: typeof REASONS.trackPress | typeof REASONS.drag,
		event: PointerEvent | TouchEvent,
	) {
		if (drag.apply(proposal, reason, event) && proposal.didSwap) {
			focusThumb(proposal.thumbIndex);
		}
	}

	function handleMove(event: TouchEvent | PointerEvent) {
		const point = getFingerPoint(event, touchId);
		if (point == null) {
			return;
		}
		// A move without a button is a release some other element consumed.
		if (event.type === "pointermove" && (event as PointerEvent).buttons === 0) {
			handleEnd(event);
			return;
		}
		const proposal = drag.move({ point, track: measureTrack() }, event);
		if (proposal?.didSwap) {
			focusThumb(proposal.thumbIndex);
		}
	}

	function handleEnd(event: TouchEvent | PointerEvent) {
		if (getFingerPoint(event, touchId) == null) {
			return;
		}
		drag.end(event);
		if ("pointerId" in event && control?.hasPointerCapture(event.pointerId)) {
			control.releasePointerCapture(event.pointerId);
		}
		stopListening();
	}

	function handlePointerCancel(event: PointerEvent) {
		// The browser cancels a touch pointer once it pans; the touch listeners keep tracking the
		// finger until `touchend` or `touchcancel`.
		if (touchId != null) {
			return;
		}
		handleEnd(event);
	}

	function stopListening() {
		const doc = ownerDocument(control);
		doc.removeEventListener("pointermove", handleMove);
		doc.removeEventListener("pointerup", handleEnd);
		doc.removeEventListener("pointercancel", handlePointerCancel);
		doc.removeEventListener("touchmove", handleMove);
		doc.removeEventListener("touchend", handleEnd);
		doc.removeEventListener("touchcancel", handleEnd);
		touchId = null;
		pointerGesture = false;
		drag.stop();
	}

	function onTouchStart(event: TouchEvent) {
		// Only the `touchstart` right after `pointerdown` belongs to the pointer gesture: the flag is
		// consumed here, where it can't outlive a canceled gesture.
		const startedByPointer = pointerGesture;
		pointerGesture = false;
		if (slider.disabled) {
			return;
		}
		if (isTargetDisabledThumb(getTarget(event))) {
			drag.resetPressedThumb();
			return;
		}
		const touch = event.changedTouches[0];
		if (touch == null) {
			return;
		}
		touchId = touch.identifier;
		// The pointer handlers already started this gesture: only add the touch listeners, which keep
		// tracking the finger if the browser cancels the pointer.
		if (!startedByPointer) {
			const pressed = press({ x: touch.clientX, y: touch.clientY }, "touch");
			if (pressed == null) {
				return;
			}
			focusPressedThumb(pressed);
			if (pressed.jump) {
				applyProposal(pressed.proposal, REASONS.trackPress, event);
			}
		}
		// Native, not `on()`: the moves after this touch must be heard at once.
		const doc = ownerDocument(control);
		doc.addEventListener("touchmove", handleMove, { passive: true });
		doc.addEventListener("touchend", handleEnd, { passive: true });
		doc.addEventListener("touchcancel", handleEnd, { passive: true });
	}

	const onpointerdown: PointerEventHandler<HTMLDivElement> = (event) => {
		// Replaces a flag left by a canceled gesture that had no `touchstart` to consume it.
		pointerGesture = false;
		const target = getTarget(event);
		if (
			!control ||
			slider.disabled ||
			event.defaultPrevented ||
			!isElement(target) ||
			// Only the primary button.
			event.button !== 0
		) {
			return;
		}
		if (isTargetDisabledThumb(target)) {
			drag.resetPressedThumb();
			return;
		}
		const pressed = press({ x: event.clientX, y: event.clientY }, "pointer");
		if (pressed == null) {
			return;
		}
		if (pressed.focus === "keep") {
			// Keeps the focused thumb's focus (and its focus ring) through the press.
			event.preventDefault();
		}
		focusPressedThumb(pressed);
		if (pressed.jump) {
			applyProposal(pressed.proposal, REASONS.trackPress, event);
		}
		if (event.pointerId) {
			changePointerCapture(control, event.pointerId, "setPointerCapture");
		}
		// A touch or pen press can be followed by a compatibility `touchstart` (Apple Pencil).
		pointerGesture = isTouchLikePointerType(event.pointerType as "touch" | "pen" | "mouse" | "");
		// Native, not `on()`: the moves after this press must be heard at once.
		const doc = ownerDocument(control);
		doc.addEventListener("pointermove", handleMove, { passive: true });
		doc.addEventListener("pointerup", handleEnd, { once: true });
		doc.addEventListener("pointercancel", handlePointerCancel, { once: true });
	};

	const attachControl: Attachment<HTMLElement> = (element) => {
		control = element;
		styles ??= ownerWindow(element).getComputedStyle(element);
		const releaseControl = slider.setControlElement(element);
		const offTouchStart = on(element, "touchstart", onTouchStart, { passive: true });
		// A gesture in progress stops when the slider is disabled.
		watch(
			() => slider.disabled,
			(disabled) => {
				if (disabled) {
					stopListening();
				}
			},
		);
		return () => {
			offTouchStart();
			releaseControl();
			cancelFocusFrame?.();
			cancelFocusFrame = null;
			stopListening();
			if (control === element) {
				control = null;
			}
		};
	};
	const attachments = attachmentProps(attachControl);
	// The server's script finds the control by this marker.
	const marker = $derived(
		slider.renderBeforeHydration ? { [SLIDER_CONTROL_ATTRIBUTE]: "" } : undefined,
	);
</script>

<Part
	tag="div"
	bind:ref
	state={slider.state}
	attrs={sliderStateMapping}
	{...marker}
	{onpointerdown}
	{...attachments}
	user={rest}
/>
