<!--
  @component
  Indicates whether the item is selected. Renders a `<view>` element.
-->
<script lang="ts">
	import { IndicatorStore } from "@sohedra/primitives-core/foundation/indicator";
	import { itemIndicatorState } from "@sohedra/primitives-core/select";

	import { Indicator } from "../../foundation/indicator/index.js";
	import { lynxPlatform } from "../../foundation/kernel/index.js";
	import { transitionStatusMapping } from "../../foundation/presence/index.js";
	import { SelectItemContext } from "./select-context.js";
	import type { SelectItemIndicatorProps } from "./select-types.js";

	// 1. Props
	let { keepMounted = false, ref = $bindable(null), ...rest }: SelectItemIndicatorProps = $props();

	// 2. Store and context
	const item = SelectItemContext.get("Select.ItemIndicator");
	const indicator = new IndicatorStore(() => ({ shown: item.selected }), {
		scheduler: lynxPlatform.scheduler,
	});
	indicator.connect();
</script>

<Indicator
	bind:ref
	{indicator}
	state={itemIndicatorState(item.selected, indicator.transitionStatus)}
	attrs={transitionStatusMapping}
	{keepMounted}
	user={rest}
/>
