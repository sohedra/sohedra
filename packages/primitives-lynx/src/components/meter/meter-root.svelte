<!--
  @component
  Groups all parts of the meter and provides the value for screen readers. Renders a `<view>`
  element.
-->
<script lang="ts">
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { MeterStore } from "@sohedra/primitives-core/meter";

	import { lynxPlatform, Part, type LynxTypes } from "../../foundation/kernel/index.js";
	import { MeterRootContext } from "./meter-context.js";
	import type { MeterRootProps } from "./meter-types.js";

	// 1. Props
	let {
		value,
		min,
		max,
		format,
		locale,
		getAriaValueText,
		ref = $bindable(null),
		...rest
	}: MeterRootProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const meter = new MeterStore<LynxTypes>(
		() => ({ value, min, max, format, locale, getAriaValueText }),
		{ platform: lynxPlatform, labelId: sohedraId(uid, "label") },
	);
	meter.connect();
	MeterRootContext.set(meter);
</script>

<Part
	bind:ref
	state={meter.state}
	accessibility-element={true}
	accessibility-value={meter.ariaValueText}
	user={rest}
/>
