<!--
  An edge-aligned slider of `width` px with one 40px thumb, inside a wrapper, which the demo can't
  resize or hide. Every other prop goes to the Root. Test ids: `wrapper`, `control`, `thumb`.
-->
<script lang="ts">
	import { Slider } from "#lib/components/slider/index.js";
	import type { SliderRootProps } from "#lib/components/slider/slider-types.js";

	let { width = 200, ...rootProps }: SliderRootProps & { width?: number } = $props();
</script>

<div data-testid="wrapper">
	<Slider.Root {...rootProps} thumbAlignment="edge" style="width: {width}px">
		<Slider.Control data-testid="control" style="position: relative; width: 100%; height: 10px">
			<Slider.Track style="position: relative; width: 100%; height: 10px">
				<Slider.Thumb data-testid="thumb" style="width: 40px; height: 10px" />
			</Slider.Track>
		</Slider.Control>
	</Slider.Root>
</div>
