<!--
  @component
  The actual scrollable container of the scroll area. Renders a `<div>` element.
-->
<script module lang="ts">
	function noop() {}
</script>

<script lang="ts">
	import { Timeout, watch } from "@sohedra/primitives-core/foundation/kernel";
	import { computeScrollGeometry } from "@sohedra/primitives-core/scroll-area";
	import type { Attachment } from "svelte/attachments";
	import type { UIEventHandler } from "svelte/elements";

	import {
		attachmentProps,
		DISABLE_SCROLLBAR_CLASS_NAME,
		Part,
		useDirection,
		userAgent,
		webScheduler,
	} from "../../foundation/kernel/index.js";
	import { SCROLL_AREA_ID_ATTRIBUTE, scrollAreaStateMapping } from "./scroll-area-attributes.js";
	import { ScrollAreaRootContext, ScrollAreaViewportContext } from "./scroll-area-context.js";
	import {
		applyScrollGeometry,
		getFiniteSubtreeAnimations,
		measureScrollArea,
		partElement,
		registerOverflowEdgeVariables,
	} from "./scroll-area-measure.js";
	import type { ScrollAreaViewportProps } from "./scroll-area-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ScrollAreaViewportProps = $props();

	// 2. Store and context
	const scrollArea = ScrollAreaRootContext.get("ScrollArea.Viewport");
	const direction = useDirection();
	ScrollAreaViewportContext.set({ measure });

	// 4. Own wiring
	// The size last measured (height, scroll height, width, scroll width), so the resize
	// observer's first delivery can skip a measurement the mount already made.
	const lastMeasured = [Number.NaN, Number.NaN, Number.NaN, Number.NaN];
	let measured = false;

	/** Measures the viewport, places the thumbs and gives the store the settled values. */
	function measure() {
		const viewport = partElement(scrollArea, "viewport");
		if (!viewport) {
			return;
		}
		// Reading layout in hidden content makes the browser lay it out: the resize observer measures
		// it once it shows.
		if (
			!measured &&
			typeof viewport.checkVisibility === "function" &&
			!viewport.checkVisibility()
		) {
			return;
		}
		measured = true;
		const rtl = direction.current === "rtl";
		const metrics = measureScrollArea(viewport, scrollArea, rtl);
		lastMeasured[0] = metrics.clientHeight;
		lastMeasured[1] = metrics.scrollHeight;
		lastMeasured[2] = metrics.clientWidth;
		lastMeasured[3] = metrics.scrollWidth;
		const geometry = computeScrollGeometry(
			metrics,
			scrollArea.overflowEdgeThreshold,
			scrollArea.cornerSize,
		);
		if (geometry) {
			applyScrollGeometry(viewport, scrollArea, geometry, rtl);
		}
		scrollArea.measured(geometry, partElement(scrollArea, "corner") !== null);
	}

	function sizeUnchanged(viewport: HTMLElement): boolean {
		return (
			lastMeasured[0] === viewport.clientHeight &&
			lastMeasured[1] === viewport.scrollHeight &&
			lastMeasured[2] === viewport.clientWidth &&
			lastMeasured[3] === viewport.scrollWidth
		);
	}

	const onscroll: UIEventHandler<HTMLElement> = (event) => {
		const viewport = event.currentTarget;
		measure();
		scrollArea.viewportScrolled({ x: viewport.scrollLeft, y: viewport.scrollTop });
	};

	/**
	 * Registers the viewport, checks whether it is already hovered (no `pointerenter` comes then),
	 * and measures it again when it resizes and once the animations in it have finished.
	 */
	const attachViewport: Attachment<HTMLElement> = (viewport) => {
		scrollArea.setElement("viewport", viewport);
		registerOverflowEdgeVariables(userAgent.engine.webkit);
		if (viewport.matches(":hover")) {
			scrollArea.hoveredOnMount();
		}

		let disposed = false;
		let observer: ResizeObserver | undefined;
		if (typeof ResizeObserver !== "undefined") {
			let initialized = false;
			observer = new ResizeObserver(() => {
				// The first delivery repeats the mount's measurement, unless the size changed since.
				if (!initialized) {
					initialized = true;
					if (measured && sizeUnchanged(viewport)) {
						return;
					}
				}
				measure();
			});
			observer.observe(viewport);
		}

		// Transform animations in the subtree move the content without resizing it: measure again
		// once they finish.
		const waitForAnimations = new Timeout(webScheduler);
		waitForAnimations.start(0, () => {
			const animations = getFiniteSubtreeAnimations(viewport);
			if (animations.length === 0) {
				return;
			}
			// Drops the fulfilled values, so an unfinished animation can't retain its target.
			void Promise.allSettled(animations.map((animation) => animation.finished.then(noop))).then(
				() => {
					if (!disposed) {
						measure();
					}
				},
			);
		});

		return () => {
			disposed = true;
			observer?.disconnect();
			waitForAnimations.clear();
			if (scrollArea.element("viewport") === viewport) {
				scrollArea.setElement("viewport", null);
			}
		};
	};
	const attachments = attachmentProps(attachViewport);
	const idProps = { [SCROLL_AREA_ID_ATTRIBUTE]: `${scrollArea.rootId}-viewport` };

	// Measures again after the scrollbars and thumbs mount or unmount, the direction flips or the
	// thresholds change: a microtask later, once their elements are registered.
	watch(
		[
			() => scrollArea.hidden,
			() => direction.current,
			() => scrollArea.overflowEdgeThreshold.xStart,
			() => scrollArea.overflowEdgeThreshold.xEnd,
			() => scrollArea.overflowEdgeThreshold.yStart,
			() => scrollArea.overflowEdgeThreshold.yEnd,
		],
		() => webScheduler.microtask(measure),
	);
</script>

<!-- A viewport with nothing to scroll stays out of the tab order. -->
<Part
	tag="div"
	bind:ref
	state={scrollArea.state}
	attrs={scrollAreaStateMapping}
	{...idProps}
	tabindex={scrollArea.viewportFocusable ? 0 : -1}
	class={DISABLE_SCROLLBAR_CLASS_NAME}
	style="overflow: scroll"
	{onscroll}
	onwheel={scrollArea.userInteracted}
	onpointermove={scrollArea.userInteracted}
	onpointerenter={scrollArea.userInteracted}
	onkeydown={scrollArea.userInteracted}
	{...attachments}
	user={rest}
/>
