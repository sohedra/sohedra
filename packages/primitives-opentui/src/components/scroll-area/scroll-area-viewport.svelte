<!--
  @component
  The actual scrollable container of the scroll area. Renders a `<scrollbox>` element.
-->
<script lang="ts">
	import type { ScrollBoxRenderable } from "@opentui/core";
	import { watch } from "@sohedra/primitives-core/foundation/kernel";
	import { computeScrollGeometry } from "@sohedra/primitives-core/scroll-area";
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

	import { Part, skipInTabOrder, useDirection } from "../../foundation/kernel/index.js";
	import { ScrollAreaRootContext } from "./scroll-area-context.js";
	import type { ScrollAreaViewportProps } from "./scroll-area-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ScrollAreaViewportProps = $props();

	// 2. Store and context
	const scrollArea = ScrollAreaRootContext.get("ScrollArea.Viewport");
	const direction = useDirection();

	// 4. Own wiring
	let box: ScrollBoxRenderable | null = null;

	/** Tells the store what overflows. */
	function measure() {
		if (!box) return;
		const { scrollTop, scrollLeft, scrollWidth, scrollHeight, viewport } = box;
		const rtl = direction.current === "rtl";
		const geometry = computeScrollGeometry(
			{
				scrollTop,
				// OpenTUI counts from the left in both directions; core's right-to-left offset is 0 at the
				// right, the start, and negative from there.
				scrollLeft: rtl ? scrollLeft + viewport.width - scrollWidth : scrollLeft,
				scrollWidth,
				scrollHeight,
				clientWidth: viewport.width,
				clientHeight: viewport.height,
				rtl,
				scrollbarX: null,
				scrollbarY: null,
				thumbXMargin: null,
				thumbYMargin: null,
				// Cells are whole: a single row that is hidden is one to scroll to.
				edgeTolerance: 0,
			},
			scrollArea.overflowEdgeThreshold,
			scrollArea.cornerSize,
		);
		scrollArea.measured(geometry, false);
	}
	function scrolled() {
		if (!box) return;
		measure();
		scrollArea.viewportScrolled({ x: box.scrollLeft, y: box.scrollTop });
	}

	function attach({ renderable }: OpenTUIElement) {
		// Boundary: the element is a `<scrollbox>`, or one a `render` snippet put in its place.
		const scrollBox = renderable as ScrollBoxRenderable;
		const { viewport, content, horizontalScrollBar, verticalScrollBar } = scrollBox;
		box = scrollBox;
		viewport.on("resize", measure);
		content.on("resize", measure);
		horizontalScrollBar.on("change", scrolled);
		verticalScrollBar.on("change", scrolled);
		// A stop for Tab only while something overflows: one that has focus keeps it.
		const show = skipInTabOrder(scrollBox, () => !scrollArea.viewportFocusable);
		return () => {
			show();
			viewport.off("resize", measure);
			content.off("resize", measure);
			horizontalScrollBar.off("change", scrolled);
			verticalScrollBar.off("change", scrolled);
			box = null;
		};
	}

	// The edges are read again when their thresholds or the text's direction change.
	watch([() => scrollArea.overflowEdgeThreshold, () => direction.current], measure, { lazy: true });
</script>

<Part
	tag="scrollbox"
	bind:ref
	state={scrollArea.state}
	focusable
	onMouseScroll={scrollArea.userInteracted}
	onMouseDown={scrollArea.userInteracted}
	onMouseDrag={scrollArea.userInteracted}
	onKeyDown={scrollArea.userInteracted}
	{@attach attach}
	user={rest}
/>
