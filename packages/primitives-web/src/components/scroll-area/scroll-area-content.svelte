<!--
  @component
  A container for the content of the scroll area. Renders a `<div>` element.

  Wrap the content in it: it updates the scrollbars when the content changes size, and keeps
  scrolling fast in Safari when the scroll area contains many elements.
-->
<script lang="ts">
	import type { Attachment } from "svelte/attachments";

	import { attachmentProps, Part } from "../../foundation/kernel/index.js";
	import { scrollAreaStateMapping } from "./scroll-area-attributes.js";
	import { ScrollAreaRootContext, ScrollAreaViewportContext } from "./scroll-area-context.js";
	import { SCROLL_AREA_CONTENT_CLASS_NAME } from "./scroll-area-measure.js";
	import type { ScrollAreaContentProps } from "./scroll-area-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ScrollAreaContentProps = $props();

	// 2. Store and context
	const viewport = ScrollAreaViewportContext.get("ScrollArea.Content");
	const scrollArea = ScrollAreaRootContext.get("ScrollArea.Content");

	// 4. Own wiring
	// Content mounted after the viewport's first measurement needs the observer's first delivery to
	// bring the overflow state in step; otherwise that delivery repeats the mount's measurement.
	const measureOnFirstResize = scrollArea.measuredOnce;

	/** Has the viewport measure again when the content resizes. */
	const attachContent: Attachment<HTMLElement> = (element) => {
		if (typeof ResizeObserver === "undefined") {
			return;
		}
		let initialized = false;
		const observer = new ResizeObserver(() => {
			if (!initialized) {
				initialized = true;
				if (!measureOnFirstResize) {
					return;
				}
			}
			viewport.measure();
		});
		observer.observe(element);
		return () => observer.disconnect();
	};
	const attachments = attachmentProps(attachContent);
</script>

<Part
	tag="div"
	bind:ref
	state={scrollArea.state}
	attrs={scrollAreaStateMapping}
	role="presentation"
	class={SCROLL_AREA_CONTENT_CLASS_NAME}
	style="min-width: fit-content"
	{...attachments}
	user={rest}
/>
