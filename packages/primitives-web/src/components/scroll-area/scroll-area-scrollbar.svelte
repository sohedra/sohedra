<!--
  @component
  A vertical or horizontal scrollbar for the scroll area. Renders a `<div>` element.
-->
<script lang="ts">
	import type { Attachment } from "svelte/attachments";
	import type { MouseEventHandler, PointerEventHandler } from "svelte/elements";

	import { attachmentProps, Part, useDirection } from "../../foundation/kernel/index.js";
	import {
		SCROLL_AREA_ID_ATTRIBUTE,
		ScrollAreaRootCssVariables,
		ScrollAreaScrollbarCssVariables,
		scrollAreaStateMapping,
	} from "./scroll-area-attributes.js";
	import { ScrollAreaRootContext, ScrollAreaScrollbarContext } from "./scroll-area-context.js";
	import { endThumbDrag, pressThumbTrack, wheelThumbTrack } from "./scroll-area-thumb-drag.js";
	import type { ScrollAreaScrollbarProps } from "./scroll-area-types.js";

	// 1. Props
	let {
		orientation = "vertical",
		keepMounted = false,
		ref = $bindable(null),
		...rest
	}: ScrollAreaScrollbarProps = $props();

	// 2. Store and context
	const scrollArea = ScrollAreaRootContext.get("ScrollArea.Scrollbar");
	const direction = useDirection();
	ScrollAreaScrollbarContext.set({
		get orientation() {
			return orientation;
		},
	});
	const scrollbarState = $derived(scrollArea.scrollbarState(orientation));

	// 4. Own wiring
	const onpointerdown: PointerEventHandler<HTMLElement> = (event) => {
		pressThumbTrack(scrollArea, event, orientation, direction.current === "rtl");
	};
	// Native scrollbars don't move focus when pressed, whichever button is used (here rather than
	// on the thumb, so the bubbled press covers both).
	const onmousedown: MouseEventHandler<HTMLElement> = (event) => {
		event.preventDefault();
	};
	// A release on the track ends the drag, and so does a canceled gesture there.
	const onpointerup: PointerEventHandler<HTMLElement> = (event) => {
		endThumbDrag(scrollArea, event);
	};

	/** Registers the scrollbar for its axis, and listens for the wheels it may consume. */
	const attachScrollbar: Attachment<HTMLElement> = (element) => {
		const part = orientation === "vertical" ? "scrollbarY" : "scrollbarX";
		scrollArea.setElement(part, element);
		const onwheel = (event: WheelEvent) => {
			wheelThumbTrack(scrollArea, event, orientation, direction.current === "rtl");
		};
		// Native: Svelte makes a wheel handler passive, and `on()` adds it a microtask late.
		element.addEventListener("wheel", onwheel, { passive: false });
		return () => {
			element.removeEventListener("wheel", onwheel);
			if (scrollArea.element(part) === element) {
				scrollArea.setElement(part, null);
			}
		};
	};
	const attachments = attachmentProps(attachScrollbar);
	const idProps = { [SCROLL_AREA_ID_ATTRIBUTE]: `${scrollArea.rootId}-scrollbar` };

	// Invisible until the viewport was first measured, unless kept mounted.
	const style = $derived.by(() => {
		const hidden = !scrollArea.measuredOnce && !keepMounted;
		const { width, height } = scrollArea.thumbSize;
		const axis =
			orientation === "vertical"
				? `top: 0; bottom: var(${ScrollAreaRootCssVariables.scrollAreaCornerHeight}); inset-inline-end: 0; ${ScrollAreaScrollbarCssVariables.scrollAreaThumbHeight}: ${height}px`
				: `inset-inline-start: 0; inset-inline-end: var(${ScrollAreaRootCssVariables.scrollAreaCornerWidth}); bottom: 0; ${ScrollAreaScrollbarCssVariables.scrollAreaThumbWidth}: ${width}px`;
		return `position: absolute; touch-action: none; -webkit-user-select: none; user-select: none;${hidden ? " visibility: hidden;" : ""} ${axis}`;
	});
</script>

{#if scrollArea.scrollbarRendered(orientation, keepMounted)}
	<Part
		tag="div"
		bind:ref
		state={scrollbarState}
		attrs={scrollAreaStateMapping}
		{...idProps}
		aria-hidden={true}
		{onpointerdown}
		{onmousedown}
		{onpointerup}
		onpointercancel={onpointerup}
		{style}
		{...attachments}
		user={rest}
	/>
{/if}
