<!--
  @component
  Indicates whether the checkbox item is ticked. Renders a `<span>` element.
-->
<script lang="ts">
	import { IndicatorStore } from "@sohedra/primitives-core/foundation/indicator";

	import { Indicator } from "../../foundation/indicator/index.js";
	import { webScheduler } from "../../foundation/kernel/index.js";
	import { menuIndicatorStateMapping } from "./menu-attributes.js";
	import { MenuCheckboxItemContext } from "./menu-context.js";
	import type { MenuCheckboxItemIndicatorProps } from "./menu-types.js";

	// 1. Props
	let {
		keepMounted = false,
		ref = $bindable(null),
		...rest
	}: MenuCheckboxItemIndicatorProps = $props();

	// 2. Store and context
	const item = MenuCheckboxItemContext.get("Menu.CheckboxItemIndicator");
	// An unchecked item's indicator stays mounted while it animates out.
	const indicator = new IndicatorStore(() => ({ shown: item.checked }), {
		scheduler: webScheduler,
		waitsForExit: true,
	});
	indicator.connect();
</script>

<Indicator
	bind:ref
	{indicator}
	state={item.indicatorState(indicator)}
	attrs={menuIndicatorStateMapping}
	{keepMounted}
	user={rest}
/>
