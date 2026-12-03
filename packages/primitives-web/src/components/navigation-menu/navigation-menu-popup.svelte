<!--
  @component
  A container for the navigation menu contents. Renders a `<nav>` element.
-->
<script lang="ts">
	import { partId, sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import {
		attachRef,
		DirectionContext,
		LTR,
		mergeStyles,
		Part,
	} from "../../foundation/kernel/index.js";
	import { popupTransitionStateMapping } from "../../foundation/popup/index.js";
	import { DISABLED_TRANSITIONS_STYLE } from "../../foundation/presence/index.js";
	import {
		NavigationMenuPositionerContext,
		NavigationMenuRootContext,
	} from "./navigation-menu-context.js";
	import type {
		NavigationMenuPopupProps,
		NavigationMenuPopupState,
	} from "./navigation-menu-types.js";

	// 1. Props
	let { id: idProp, ref = $bindable(null), ...rest }: NavigationMenuPopupProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const store = NavigationMenuRootContext.get("NavigationMenu.Popup");
	const positioner = NavigationMenuPositionerContext.get("NavigationMenu.Popup");
	const direction = DirectionContext.getOr(LTR);
	const state: NavigationMenuPopupState = $derived({
		open: store.popup.open,
		transitionStatus: store.popup.transitionStatus,
		side: positioner.side,
		align: positioner.align,
		anchorHidden: positioner.anchorHidden,
	});

	// 4. Own wiring
	// On the top or physical-left side, the popup grows away from the anchor: it is pinned to the
	// Positioner's far edges.
	function originSideStyle(side: string, rtl: boolean): string | undefined {
		const physicalLeft = side === "left" || (rtl ? side === "inline-end" : side === "inline-start");
		if (side !== "top" && !physicalLeft) {
			return undefined;
		}
		const vertical = side === "top" ? "bottom" : "top";
		return `position: absolute; ${vertical}: 0; ${physicalLeft ? "right" : "left"}: 0`;
	}

	const style = $derived(
		mergeStyles(
			originSideStyle(positioner.side, direction.direction === "rtl"),
			store.popup.transitionStatus === "starting" ? DISABLED_TRANSITIONS_STYLE : undefined,
		),
	);

	const attachPopup = attachRef<HTMLElement>(
		(element) => store.popup.setPopupElement(element),
		() => store.popup.popupElement as HTMLElement | null,
	);
</script>

<Part
	tag="nav"
	bind:ref
	{state}
	attrs={popupTransitionStateMapping}
	id={partId(idProp, sohedraId(uid))}
	tabindex={-1}
	{style}
	{@attach attachPopup}
	user={rest}
/>
