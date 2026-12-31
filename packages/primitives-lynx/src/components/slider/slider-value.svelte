<!--
  @component
  Displays the current value of the slider as text. Renders a `<text>` element.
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
</script>

<!-- The formatted values, or the `children` snippet given them. -->
{#snippet body({ state }: { state: SliderValueState })}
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

<Part
	tag="text"
	bind:ref
	state={slider.state}
	attrs={sliderStateMapping}
	accessibility-element={false}
	user={rest}
	{body}
/>
