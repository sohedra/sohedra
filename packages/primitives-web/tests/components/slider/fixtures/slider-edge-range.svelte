<!--
  An edge-aligned range slider of `width` px whose thumbs (40px wide) follow `value`, keyed by their
  index or, with `keyByValue`, by their value, which the demo's thumbs can't be. Test ids:
  `control`, `indicator`, `thumb-<key>`.
-->
<script lang="ts">
	import { Slider } from "#lib/components/slider/index.js";

	let {
		value,
		width = 200,
		keyByValue = false,
	}: { value: number[]; width?: number; keyByValue?: boolean } = $props();
</script>

<Slider.Root {value} thumbAlignment="edge" style="width: {width}px">
	<Slider.Control data-testid="control" style="position: relative; width: 100%; height: 10px">
		<Slider.Track style="position: relative; width: 100%; height: 10px">
			<Slider.Indicator data-testid="indicator" />
			{#each value as thumbValue, index (keyByValue ? thumbValue : index)}
				<Slider.Thumb
					{index}
					data-testid="thumb-{keyByValue ? thumbValue : index}"
					style="width: 40px; height: 10px"
				/>
			{/each}
		</Slider.Track>
	</Slider.Control>
</Slider.Root>
