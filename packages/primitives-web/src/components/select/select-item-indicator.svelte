<!--
  @component
  Indicates whether the select item is selected. Renders a `<span>` element.
-->
<script lang="ts">
	import { IndicatorStore } from "@sohedra/primitives-core/foundation/indicator";
	import { itemIndicatorState } from "@sohedra/primitives-core/select";

	import { Indicator } from "../../foundation/indicator/index.js";
	import { webScheduler } from "../../foundation/kernel/index.js";
	import { transitionStatusMapping } from "../../foundation/presence/index.js";
	import { SelectItemContext } from "./select-context.js";
	import type { SelectItemIndicatorProps } from "./select-types.js";

	// 1. Props
	let { keepMounted = false, ref = $bindable(null), ...rest }: SelectItemIndicatorProps = $props();

	// 2. Store and context
	const item = SelectItemContext.get("Select.ItemIndicator");
	const indicator = new IndicatorStore(() => ({ shown: item.selected }), {
		scheduler: webScheduler,
	});
	indicator.connect();
</script>

<Indicator
	bind:ref
	{indicator}
	state={itemIndicatorState(item.selected, indicator.transitionStatus)}
	attrs={transitionStatusMapping}
	{keepMounted}
	decorative
	user={rest}
/>
