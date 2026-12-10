<!--
  @component
  A viewport for displaying content transitions. Renders a `<div>` element.
-->
<script lang="ts">
	import { AnchoredViewport, viewportStateMapping } from "../../foundation/position/index.js";
	import { MenuPositionerContext, MenuRootContext } from "./menu-context.js";
	import type { MenuViewportProps } from "./menu-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: MenuViewportProps = $props();

	// 2. Store and context
	const menu = MenuRootContext.get("Menu.Viewport");
	const positioner = MenuPositionerContext.get("Menu.Viewport");
</script>

<AnchoredViewport
	bind:ref
	part="Menu.Viewport"
	popup={menu.popup}
	state={(viewport) => ({ ...viewport, instant: menu.instant })}
	side={positioner.side}
	attrs={viewportStateMapping}
	user={rest}
/>
