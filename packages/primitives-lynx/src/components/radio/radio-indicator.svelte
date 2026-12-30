<!--
  @component
  Indicates whether the radio button is selected. Renders a `<view>` element.
-->
<script lang="ts">
	import { IndicatorStore } from "@sohedra/primitives-core/foundation/indicator";
	import { radioIndicatorState } from "@sohedra/primitives-core/radio";

	import { Indicator } from "../../foundation/indicator/index.js";
	import { lynxPlatform } from "../../foundation/kernel/index.js";
	import { radioIndicatorStateMapping } from "./radio-attributes.js";
	import { RadioRootContext } from "./radio-context.js";
	import type { RadioIndicatorProps } from "./radio-types.js";

	// 1. Props
	let { keepMounted = false, ref = $bindable(null), ...rest }: RadioIndicatorProps = $props();

	// 2. Store and context
	const radio = RadioRootContext.get("Radio.Indicator");
	const indicator = new IndicatorStore(() => ({ shown: radio.state.checked }), {
		scheduler: lynxPlatform.scheduler,
		waitsForExit: true,
	});
	indicator.connect();

	// 4. Own wiring
	const state = $derived(radioIndicatorState(radio.state, indicator.transitionStatus));
</script>

<Indicator
	bind:ref
	{indicator}
	{state}
	attrs={radioIndicatorStateMapping}
	{keepMounted}
	user={rest}
/>
