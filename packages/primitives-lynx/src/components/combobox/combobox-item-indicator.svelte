<!--
  @component
  Indicates whether the item is selected. Renders a `<view>` element.
-->
<script lang="ts">
	import { comboboxItemIndicatorState } from "@sohedra/primitives-core/combobox";
	import { IndicatorStore } from "@sohedra/primitives-core/foundation/indicator";

	import { Indicator } from "../../foundation/indicator/index.js";
	import { lynxPlatform } from "../../foundation/kernel/index.js";
	import { transitionStatusMapping } from "../../foundation/presence/index.js";
	import { ComboboxItemContext } from "./combobox-context.js";
	import type { ComboboxItemIndicatorProps } from "./combobox-types.js";

	// 1. Props
	let {
		keepMounted = false,
		ref = $bindable(null),
		...rest
	}: ComboboxItemIndicatorProps = $props();

	// 2. Store and context
	const item = ComboboxItemContext.get("Combobox.ItemIndicator");
	const indicator = new IndicatorStore(() => ({ shown: item.selected }), {
		scheduler: lynxPlatform.scheduler,
	});
	indicator.connect();
</script>

<Indicator
	bind:ref
	{indicator}
	state={comboboxItemIndicatorState(item.selected, indicator.transitionStatus)}
	attrs={transitionStatusMapping}
	{keepMounted}
	user={rest}
/>
