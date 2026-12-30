<!--
  @component
  Indicates whether the checkbox is ticked. Renders a `<view>` element.
-->
<script lang="ts">
	import { checkboxIndicatorState } from "@sohedra/primitives-core/checkbox";
	import { IndicatorStore } from "@sohedra/primitives-core/foundation/indicator";

	import { Indicator } from "../../foundation/indicator/index.js";
	import { lynxPlatform } from "../../foundation/kernel/index.js";
	import { checkboxIndicatorStateMapping } from "./checkbox-attributes.js";
	import { CheckboxRootContext } from "./checkbox-context.js";
	import type { CheckboxIndicatorProps } from "./checkbox-types.js";

	// 1. Props
	let { keepMounted = false, ref = $bindable(null), ...rest }: CheckboxIndicatorProps = $props();

	// 2. Store and context
	const checkbox = CheckboxRootContext.get("Checkbox.Indicator");
	const indicator = new IndicatorStore(
		() => ({ shown: checkbox.state.checked || checkbox.state.indeterminate }),
		{
			scheduler: lynxPlatform.scheduler,
			waitsForExit: true,
		},
	);
	indicator.connect();

	// 4. Own wiring
	const state = $derived(checkboxIndicatorState(checkbox.state, indicator.transitionStatus));
</script>

<Indicator
	bind:ref
	{indicator}
	{state}
	attrs={checkboxIndicatorStateMapping(state)}
	{keepMounted}
	user={rest}
/>
