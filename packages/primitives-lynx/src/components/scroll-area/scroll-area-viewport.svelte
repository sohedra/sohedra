<!--
  @component
  The actual scrollable container of the scroll area. Renders a `<scroll-view>` element.
-->
<script lang="ts">
	import { watch } from "@sohedra/primitives-core/foundation/kernel";
	import { computeScrollGeometry } from "@sohedra/primitives-core/scroll-area";
	import type { LynxElements } from "@sohedra/svelte-lynx";

	import { Part, type Props, useDirection } from "../../foundation/kernel/index.js";
	import { scrollAreaStateMapping } from "./scroll-area-attributes.js";
	import { ScrollAreaRootContext } from "./scroll-area-context.js";
	import type { ScrollAreaViewportProps } from "./scroll-area-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ScrollAreaViewportProps = $props();

	// 2. Store and context
	const scrollArea = ScrollAreaRootContext.get("ScrollArea.Viewport");
	const direction = useDirection();

	// 4. Own wiring
	// What Lynx told last: the viewport's own size, its content's, and how far that is scrolled.
	let viewport = { width: 0, height: 0 };
	let content = { scrollWidth: 0, scrollHeight: 0 };
	let offset = { scrollLeft: 0, scrollTop: 0 };

	/** Tells the store what overflows. A scroll-view scrolls one way only. */
	function measure() {
		const { width, height } = viewport;
		const isHorizontal = rest["scroll-orientation"] === "horizontal";
		// Both sizes have to be known.
		if (width === 0 || content.scrollHeight === 0) return;
		const geometry = computeScrollGeometry(
			{
				...offset,
				clientWidth: width,
				clientHeight: height,
				scrollWidth: isHorizontal ? content.scrollWidth : width,
				scrollHeight: isHorizontal ? height : content.scrollHeight,
				rtl: direction.current === "rtl",
				scrollbarX: null,
				scrollbarY: null,
				thumbXMargin: null,
				thumbYMargin: null,
			},
			scrollArea.overflowEdgeThreshold,
			scrollArea.cornerSize,
		);
		scrollArea.measured(geometry, false);
	}

	const onlayoutchange: LynxElements["scroll-view"]["onlayoutchange"] = ({ detail }) => {
		viewport = { width: detail.width, height: detail.height };
		measure();
	};
	const oncontentsizechanged: LynxElements["scroll-view"]["oncontentsizechanged"] = ({
		detail,
	}) => {
		content = { scrollWidth: detail.scrollWidth, scrollHeight: detail.scrollHeight };
		measure();
	};
	const onscroll: LynxElements["scroll-view"]["onscroll"] = ({ detail }) => {
		const { scrollLeft, scrollTop, scrollWidth, scrollHeight } = detail;
		offset = { scrollLeft, scrollTop };
		content = { scrollWidth, scrollHeight };
		measure();
		scrollArea.viewportScrolled({ x: scrollLeft, y: scrollTop });
	};

	const own: Props = {
		onlayoutchange,
		oncontentsizechanged,
		onscroll,
		// On a phone every scroll is a finger's, also one that goes on after it.
		ontouchstart: () => scrollArea.pointerPressed("touch"),
	};

	// The edges are read again when their thresholds or the text's direction change.
	watch([() => scrollArea.overflowEdgeThreshold, () => direction.current], measure, { lazy: true });
</script>

<Part
	tag="scroll-view"
	bind:ref
	state={scrollArea.state}
	attrs={scrollAreaStateMapping}
	{...own}
	user={rest}
/>
