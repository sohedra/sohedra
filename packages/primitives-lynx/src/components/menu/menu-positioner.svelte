<!--
  @component
  Positions the menu against the trigger. Renders a `<view>` element.
-->
<script lang="ts">
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import { popupStateMapping } from "../../foundation/popup/index.js";
	import { AnchoredPositioner } from "../../foundation/position/index.js";
	import { MenuPortalContext, MenuPositionerContext, MenuRootContext } from "./menu-context.js";
	import type { MenuPositionerProps } from "./menu-types.js";

	// 1. Props
	let {
		side,
		align,
		collisionAvoidance,
		ref = $bindable(null),
		...rest
	}: MenuPositionerProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const menu = MenuRootContext.get("Menu.Positioner");
	const portal = MenuPortalContext.get("Menu.Positioner");
	const rules = $derived(menu.parentRules);

	// 4. Own wiring
	// The user's placement over the menu's defaults.
	const user = $derived({
		...rest,
		side: side ?? rules.defaultSide,
		align: align ?? rules.defaultAlign,
		collisionAvoidance: collisionAvoidance ?? {
			fallbackAxisSide: rules.submenu ? ("end" as const) : ("none" as const),
		},
	});
</script>

<AnchoredPositioner
	bind:ref
	popup={menu.popup}
	nodeId={sohedraId(uid)}
	context={MenuPositionerContext}
	state={(positioner) => menu.positionerState(positioner)}
	keepMounted={portal.keepMounted}
	attrs={popupStateMapping}
	backdrop={menu.internalBackdropMounted}
	join={(nodeId) => menu.joinPopupTree(nodeId)}
	{user}
/>
