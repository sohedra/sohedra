<!--
  @component
  Displays an element pointing toward the navigation menu's current anchor. Renders a `<div>`
  element.
-->
<script lang="ts">
	import { attachRef, mergeStyles, Part } from "../../foundation/kernel/index.js";
	import { popupStateMapping } from "../../foundation/popup/index.js";
	import { arrowStyle } from "../../foundation/position/index.js";
	import { DISABLED_TRANSITIONS_STYLE } from "../../foundation/presence/index.js";
	import {
		NavigationMenuPositionerContext,
		NavigationMenuRootContext,
	} from "./navigation-menu-context.js";
	import type {
		NavigationMenuArrowProps,
		NavigationMenuArrowState,
	} from "./navigation-menu-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: NavigationMenuArrowProps = $props();

	// 2. Store and context
	const store = NavigationMenuRootContext.get("NavigationMenu.Arrow");
	const positioner = NavigationMenuPositionerContext.get("NavigationMenu.Arrow");
	const state: NavigationMenuArrowState = $derived({
		open: store.popup.open,
		side: positioner.side,
		align: positioner.align,
		uncentered: positioner.arrowUncentered,
	});

	// 4. Own wiring
	// The anchored arrow's place, with no transitions on the popup's first frame (a kept-mounted
	// popup opening): the shared Arrow has no such frame.
	const style = $derived(
		mergeStyles(
			arrowStyle(positioner.position.arrow),
			store.popup.transitionStatus === "starting" ? DISABLED_TRANSITIONS_STYLE : undefined,
		),
	);

	// The Positioner measures the arrow to place it against the anchor.
	const attachArrow = attachRef<HTMLElement>(
		(element) => positioner.setArrowElement(element),
		() => positioner.arrowElement as HTMLElement | null,
	);
</script>

<Part
	tag="div"
	bind:ref
	{state}
	attrs={popupStateMapping}
	{style}
	aria-hidden="true"
	{@attach attachArrow}
	user={rest}
/>
