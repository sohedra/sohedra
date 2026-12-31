<!--
  @component
  A text element displaying the current value. Renders a `<span>` element.
-->
<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { MeterRootContext } from "./meter-context.js";
	import type { MeterValueProps, MeterValueState } from "./meter-types.js";

	// 1. Props
	let { ref = $bindable(null), children, ...rest }: MeterValueProps = $props();

	// 2. Store and context
	const meter = MeterRootContext.get("Meter.Value");
</script>

<!-- The formatted value, or the `children` snippet given it. -->
{#snippet content({ state }: { state: MeterValueState })}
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

<Part tag="span" bind:ref state={meter.state} aria-hidden={true} user={rest} body={content} />
