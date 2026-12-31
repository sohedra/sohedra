<!--
  @component
  A text element displaying the current value. Renders a `<text>` element.
-->
<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { MeterRootContext } from "./meter-context.js";
	import type { MeterValueProps, MeterValueState } from "./meter-types.js";

	// 1. Props
	let { children, ref = $bindable(null), ...rest }: MeterValueProps = $props();

	// 2. Store and context
	const meter = MeterRootContext.get("Meter.Value");
</script>

<!-- The formatted value, or the `children` snippet given it. -->
{#snippet body({ state }: { state: MeterValueState })}
	{#if children}
		{@render children({
			formattedValue: meter.formattedValue,
			value: meter.value,
			state,
		})}
	{:else}
		{meter.formattedValue}
	{/if}
{/snippet}

<Part tag="text" bind:ref state={meter.state} accessibility-element={false} user={rest} {body} />
