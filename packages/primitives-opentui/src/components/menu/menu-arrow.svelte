<!--
  @component
  Displays an element positioned against the menu anchor. Renders a `<box>` element.
-->
<script lang="ts">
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

<AnchoredArrow bind:ref state={positioner.arrowState} {positioner} user={rest} />
