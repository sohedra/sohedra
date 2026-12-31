<!--
  @component
  Displays the current value of the slider as text. Renders an `<output>` element.
-->
<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { sliderStateMapping } from "./slider-attributes.js";
	import { SliderRootContext } from "./slider-context.js";
	import type { SliderValueProps, SliderValueState } from "./slider-types.js";

	// 1. Props
	let { ref = $bindable(null), children, ...rest }: SliderValueProps = $props();

	// 2. Store and context
	const slider = SliderRootContext.get("Slider.Value");

	// 4. Own wiring
	// The thumbs' inputs, in document order.
	const outputFor = $derived(
		slider.thumbs.entries
			.map((entry) => entry.registration.metadata?.inputId)
			.join(" ")
			.trim() || undefined,
	);
</script>

<!-- The formatted values, or the `children` snippet given them. -->
{#snippet content({ state }: { state: SliderValueState })}
	{#if children}
		{@render children({
			formattedValues: slider.formattedValues,
			values: slider.values,
			state,
		})}
	{:else}
		{slider.formattedValues.join(" – ")}
	{/if}
{/snippet}

<!-- `aria-live` is off by default: it would keep announcing while a thumb is dragged. -->
<Part
	tag="output"
	bind:ref
	state={slider.state}
	attrs={sliderStateMapping}
	aria-live="off"
	for={outputFor}
	user={rest}
	body={content}
/>
