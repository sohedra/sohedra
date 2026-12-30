<!--
  @component
  Indicates whether the radio item is selected. Renders a `<view>` element.
-->
<script lang="ts">
	import { IndicatorStore } from "@sohedra/primitives-core/foundation/indicator";

	import { Indicator } from "../../foundation/indicator/index.js";
	import { lynxPlatform } from "../../foundation/kernel/index.js";
	import { menuIndicatorStateMapping } from "./menu-attributes.js";
	import { MenuRadioItemContext } from "./menu-context.js";
	import type { MenuRadioItemIndicatorProps } from "./menu-types.js";

	// 1. Props
	let {
		keepMounted = false,
		ref = $bindable(null),
		...rest
	}: MenuRadioItemIndicatorProps = $props();

	// 2. Store and context
	const item = MenuRadioItemContext.get("Menu.RadioItemIndicator");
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
