<!--
  A 100px slider with a Value and a Track holding an Indicator (`indicator`) and a thumb per value
  (`index` set for a range), rendered on the server: the demo has no fixed size to place thumbs in.
-->
<script lang="ts">
	import { Slider } from "#lib/components/slider/index.js";
	import type { SliderRootProps } from "#lib/components/slider/slider-types.js";

	let {
		defaultValue,
		thumbAlignment,
		indicator = true,
	}: {
		defaultValue: number | number[];
		thumbAlignment?: SliderRootProps["thumbAlignment"];
		indicator?: boolean;
	} = $props();
</script>

<Slider.Root {defaultValue} {thumbAlignment} style="width: 100px">
	<Slider.Value />
	<Slider.Control>
		<Slider.Track>
			{#if indicator}
				<Slider.Indicator />
			{/if}
			{#if Array.isArray(defaultValue)}
				{#each defaultValue as _, index (index)}
					<Slider.Thumb {index} data-testid="thumb" />
				{/each}
			{:else}
				<Slider.Thumb data-testid="thumb" />
			{/if}
		</Slider.Track>
	</Slider.Control>
</Slider.Root>
