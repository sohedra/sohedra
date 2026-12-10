<!--
  @component
  The draggable part of the scrollbar that indicates the current scroll position. Renders a
  `<div>` element.
-->
<script lang="ts">
	import type { Attachment } from "svelte/attachments";
	import type { PointerEventHandler } from "svelte/elements";

	import { attachmentProps, Part } from "../../foundation/kernel/index.js";
	import { ScrollAreaScrollbarCssVariables } from "./scroll-area-attributes.js";
	import { ScrollAreaRootContext, ScrollAreaScrollbarContext } from "./scroll-area-context.js";
	import { endThumbDrag, moveThumbDrag, startThumbDrag } from "./scroll-area-thumb-drag.js";
	import type { ScrollAreaThumbProps } from "./scroll-area-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ScrollAreaThumbProps = $props();

	// 2. Store and context
	const scrollArea = ScrollAreaRootContext.get("ScrollArea.Thumb");
	const scrollbar = ScrollAreaScrollbarContext.get("ScrollArea.Thumb");
	const thumbState = $derived(scrollArea.thumbState(scrollbar.orientation));

	// 4. Own wiring
	const onpointerdown: PointerEventHandler<HTMLElement> = (event) => {
		startThumbDrag(scrollArea, event, scrollbar.orientation);
	};
	const onpointermove: PointerEventHandler<HTMLElement> = (event) => {
		moveThumbDrag(scrollArea, event);
	};
	const onpointerup: PointerEventHandler<HTMLElement> = (event) => {
		endThumbDrag(scrollArea, event);
	};

	/** Registers the thumb for its scrollbar's axis. */
	const attachThumb: Attachment<HTMLElement> = (element) => {
		const part = scrollbar.orientation === "vertical" ? "thumbY" : "thumbX";
		scrollArea.setElement(part, element);
		return () => {
			if (scrollArea.element(part) === element) {
				scrollArea.setElement(part, null);
			}
		};
	};
	const attachments = attachmentProps(attachThumb);

	// Sized by its scrollbar's thumb size variable; invisible until the viewport was measured.
	const style = $derived(
		`${scrollArea.measuredOnce ? "" : "visibility: hidden; "}${
			scrollbar.orientation === "vertical"
				? `height: var(${ScrollAreaScrollbarCssVariables.scrollAreaThumbHeight})`
				: `width: var(${ScrollAreaScrollbarCssVariables.scrollAreaThumbWidth})`
		}`,
	);
</script>

<Part
	tag="div"
	bind:ref
	state={thumbState}
	{onpointerdown}
	{onpointermove}
	{onpointerup}
	onpointercancel={onpointerup}
	{style}
	{...attachments}
	user={rest}
/>
