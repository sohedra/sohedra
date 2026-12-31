<!--
  @component
  Groups all parts of the meter and provides the value for screen readers. Renders a `<div>`
  element.
-->
<script lang="ts">
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { MeterStore, type MeterRootState } from "@sohedra/primitives-core/meter";

	import { Part, visuallyHidden, webPlatform } from "../../foundation/kernel/index.js";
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
		children,
		...rest
	}: MeterRootProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const meter = new MeterStore(() => ({ value, min, max, format, locale, getAriaValueText }), {
		platform: webPlatform,
		labelId: sohedraId(uid, "label"),
	});
	meter.connect();
	MeterRootContext.set(meter);
</script>

<!-- The hidden text makes screen readers read the label. -->
{#snippet content({ state }: { state: MeterRootState })}
	{@render children?.({
		state,
	})}<span role="presentation" style={visuallyHidden}>x</span>
{/snippet}

<Part
	tag="div"
	bind:ref
	state={meter.state}
	aria-labelledby={meter.labelId.current}
	aria-valuemax={meter.max}
	aria-valuemin={meter.min}
	aria-valuenow={meter.clampedValue}
	aria-valuetext={meter.ariaValueText}
	role="meter"
	user={rest}
	body={content}
/>
