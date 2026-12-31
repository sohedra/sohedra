<!--
  @component
  An element that scrolls the select popup when hovered: the shared part behind
  Select.ScrollUpArrow and Select.ScrollDownArrow. Doesn't render for touch input. Renders a
  `<div>` element.
-->
<script module lang="ts">
	// How often a hovered arrow scrolls by another item, in milliseconds.
	const SCROLL_INTERVAL = 40;
</script>

<script lang="ts">
	import { Timeout } from "@sohedra/primitives-core/foundation/kernel";
	import {
		getMaxScrollOffset,
		getScrollArrowTarget,
		normalizeScrollOffset,
		type SelectScrollArrowState,
		SelectScrollArrowStore,
	} from "@sohedra/primitives-core/select";
	import { untrack } from "svelte";
	import type { MouseEventHandler } from "svelte/elements";

	import { Part, webScheduler, type WebTypes } from "../../foundation/kernel/index.js";
	import { attachPresenceExit, transitionStatusMapping } from "../../foundation/presence/index.js";
	import { SelectPositionerContext, SelectRootContext } from "./select-context.js";
	import type { SelectScrollArrowProps } from "./select-types.js";

	// 1. Props
	let {
		direction,
		keepMounted = false,
		ref = $bindable(null),
		children,
		...rest
	}: SelectScrollArrowProps = $props();

	// 2. Store and context
	const select = SelectRootContext.get(
		untrack(() => direction) === "up" ? "Select.ScrollUpArrow" : "Select.ScrollDownArrow",
	);
	const positioner = SelectPositionerContext.get(
		untrack(() => direction) === "up" ? "Select.ScrollUpArrow" : "Select.ScrollDownArrow",
	);
	// The direction is fixed by the part that renders this one.
	const arrow = new SelectScrollArrowStore<WebTypes>({
		select,
		positioner,
		direction: untrack(() => direction),
		scheduler: webScheduler,
	});
	arrow.connect();

	// 4. Own wiring
	// While the pointer moves over the arrow, the list scrolls one item at a time toward the
	// arrow's edge, clearing the highlight, until it reaches the edge or the pointer leaves.
	const timeout = new Timeout(webScheduler);
	let element: HTMLElement | null = null;

	function scrollNextItem() {
		const scroller = (select.listElement ?? select.popup.popupElement) as HTMLElement | null;
		if (!scroller) {
			return;
		}
		select.setActiveIndex(null);
		select.scrollArrows.measure(scroller.scrollHeight, scroller.clientHeight, scroller.scrollTop);
		const up = arrow.direction === "up";
		const max = getMaxScrollOffset(scroller.scrollHeight, scroller.clientHeight);
		const scrollTop = normalizeScrollOffset(scroller.scrollTop, max);
		if (scrollTop !== scroller.scrollTop) {
			scroller.scrollTop = scrollTop;
		}
		if (scrollTop === (up ? 0 : max)) {
			timeout.clear();
			return;
		}
		const items = select.collection.elements as HTMLElement[];
		if (items.length > 0) {
			scroller.scrollTop = getScrollArrowTarget(
				items.map((item) => ({ top: item.offsetTop, height: item.offsetHeight })),
				up,
				scrollTop,
				scroller.clientHeight,
				element?.offsetHeight || 0,
				max,
			);
		}
		timeout.start(SCROLL_INTERVAL, scrollNextItem);
	}

	const onmousemove: MouseEventHandler<HTMLElement> = (event) => {
		if ((event.movementX === 0 && event.movementY === 0) || timeout.isStarted()) {
			return;
		}
		element = event.currentTarget;
		select.setActiveIndex(null);
		timeout.start(SCROLL_INTERVAL, scrollNextItem);
	};
	const onmouseleave = () => timeout.clear();

	// The scrolling never outlives the arrow.
	$effect(() => timeout.clear);

	const attachExit = attachPresenceExit(arrow.presence);
</script>

<!-- The user's `children`, else an arrow pointing its way. -->
{#snippet content({ state }: { state: SelectScrollArrowState })}
	{#if children}
		{@render children({
			state,
		})}
	{:else}
		{arrow.direction === "up" ? "▲" : "▼"}
	{/if}
{/snippet}

{#if arrow.presence.mounted || keepMounted}
	<Part
		tag="div"
		bind:ref
		state={arrow.state}
		attrs={transitionStatusMapping}
		aria-hidden="true"
		style="position: absolute"
		{@attach attachExit}
		{onmousemove}
		{onmouseleave}
		user={rest}
		body={content}
	/>
{/if}
