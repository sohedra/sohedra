<!--
  Slider labelled as a page has it, for the accessibility, server and hydration tests: a named
  slider with one thumb, or a range (`range`) whose thumbs are named Minimum and Maximum.
-->
<script lang="ts">
	import { Slider } from "#lib/components/slider/index.js";
	import type { SliderRootProps } from "#lib/components/slider/slider-types.js";

	let { range = false, ...rootProps }: SliderRootProps & { range?: boolean } = $props();
</script>

<Slider.Root defaultValue={range ? [20, 60] : 40} name="volume" {...rootProps}>
	<Slider.Label>Volume</Slider.Label>
	<Slider.Value />
	<Slider.Control>
		<Slider.Track>
			<Slider.Indicator />
			{#if range}
				<Slider.Thumb index={0} aria-label="Minimum" />
				<Slider.Thumb index={1} aria-label="Maximum" />
			{:else}
				<Slider.Thumb />
			{/if}
		</Slider.Track>
	</Slider.Control>
</Slider.Root>
