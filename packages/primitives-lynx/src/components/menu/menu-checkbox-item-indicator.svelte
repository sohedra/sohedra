<!--
  @component
  Indicates whether the checkbox item is ticked. Renders a `<view>` element.
-->
<script lang="ts">
	import { IndicatorStore } from "@sohedra/primitives-core/foundation/indicator";

	import { Indicator } from "../../foundation/indicator/index.js";
	import { lynxPlatform } from "../../foundation/kernel/index.js";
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
	const indicator = new IndicatorStore(() => ({ shown: item.checked }), {
		scheduler: lynxPlatform.scheduler,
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
