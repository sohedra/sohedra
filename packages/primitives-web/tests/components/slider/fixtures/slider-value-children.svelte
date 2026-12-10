<!--
  Slider.Value with a `children` snippet that hands its arguments to `onRender`, which the demo's
  Value doesn't take; optionally two thumbs.
-->
<script lang="ts">
	import { Slider } from "#lib/components/slider/index.js";

	let {
		defaultValue,
		format,
		thumbs = 0,
		onRender,
	}: {
		defaultValue: number | number[];
		format?: Intl.NumberFormatOptions;
		thumbs?: number;
		onRender?: (formattedValues: readonly string[], values: readonly number[]) => void;
	} = $props();
</script>

<Slider.Root {defaultValue} {format}>
	{#if onRender}
		<Slider.Value data-testid="output">
			{#snippet children({ formattedValues, values })}{onRender(formattedValues, values)}{/snippet}
		</Slider.Value>
	{:else}
		<Slider.Value data-testid="output" />
	{/if}
	{#if thumbs > 0}
		<Slider.Control>
			{#each { length: thumbs }, index (index)}
				<Slider.Thumb {index} />
			{/each}
		</Slider.Control>
	{/if}
</Slider.Root>
