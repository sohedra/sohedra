<!--
  @component
  Displays an element positioned against the menu anchor. Renders a `<view>` element.
-->
<script lang="ts">
	import { popupStateMapping } from "../../foundation/popup/index.js";
	import { AnchoredArrow } from "../../foundation/position/index.js";
	import { MenuPositionerContext, MenuRootContext } from "./menu-context.js";
	import type { MenuArrowProps } from "./menu-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: MenuArrowProps = $props();

	// 2. Store and context
	// The Arrow belongs in a Menu.Root: outside one this throws first.
	MenuRootContext.get("Menu.Arrow");
	const positioner = MenuPositionerContext.get("Menu.Arrow");
</script>

<AnchoredArrow
	bind:ref
	state={positioner.arrowState}
	attrs={popupStateMapping}
	{positioner}
	user={rest}
/>
