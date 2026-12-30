<!--
  @component
  A viewport for the menu's content, which knows from which trigger the popup came. Renders a
  `<view>` element.
-->
<script lang="ts">
	import { AnchoredViewport, viewportStateMapping } from "../../foundation/position/index.js";
	import { MenuRootContext } from "./menu-context.js";
	import type { MenuViewportProps } from "./menu-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: MenuViewportProps = $props();

	// 2. Store and context
	const menu = MenuRootContext.get("Menu.Viewport");
</script>

<AnchoredViewport
	bind:ref
	popup={menu.popup}
	state={(viewport) => ({ ...viewport, instant: menu.instant })}
	attrs={viewportStateMapping}
	user={rest}
/>
