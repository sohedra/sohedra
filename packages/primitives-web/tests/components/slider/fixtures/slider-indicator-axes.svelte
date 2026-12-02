<!--
  A 100px slider along one axis, in one direction and alignment, whose Indicator the test measures:
  the demo has no fixed size.
-->
<script lang="ts">
	import { DirectionProvider } from "#lib/components/direction-provider/index.js";
	import { Slider } from "#lib/components/slider/index.js";

	let {
		vertical,
		direction,
		range,
		edge,
	}: { vertical: boolean; direction: "ltr" | "rtl"; range: boolean; edge: boolean } = $props();
</script>

<div dir={direction}>
	<DirectionProvider {direction}>
		<Slider.Root
			defaultValue={range ? [30, 70] : 30}
			orientation={vertical ? "vertical" : "horizontal"}
			thumbAlignment={edge ? "edge" : "center"}
			style={vertical ? "height: 100px" : "width: 100px"}
		>
			<Slider.Control style={vertical ? "height: 100%" : "width: 100%"} data-testid="control">
				<Slider.Track style={vertical ? "height: 100%" : "width: 100%"}>
					<Slider.Indicator data-testid="indicator" />
					<Slider.Thumb style="width: 10px; height: 10px" />
					{#if range}
						<Slider.Thumb style="width: 10px; height: 10px" />
					{/if}
				</Slider.Track>
			</Slider.Control>
		</Slider.Root>
	</DirectionProvider>
</div>
