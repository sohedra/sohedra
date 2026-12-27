<!--
  @component
  Indicates whether the item is selected. Renders a `<box>` element.
-->
<script lang="ts">
	import { comboboxItemIndicatorState } from "@sohedra/primitives-core/combobox";
	import { IndicatorStore } from "@sohedra/primitives-core/foundation/indicator";

	import { Indicator } from "../../foundation/indicator/index.js";
	import { usePlatform } from "../../foundation/kernel/index.js";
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
		scheduler: usePlatform().scheduler,
	});
	indicator.connect();
</script>

<Indicator
	bind:ref
	{indicator}
	state={comboboxItemIndicatorState(item.selected, indicator.transitionStatus)}
	{keepMounted}
	user={rest}
/>
