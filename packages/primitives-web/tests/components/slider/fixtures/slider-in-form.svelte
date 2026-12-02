<!--
  A slider (one thumb, or a range) named in a native form with a reset button, optionally inside a
  Field (which marks it dirty): the demo has no form to reset.
-->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import { Slider } from "#lib/components/slider/index.js";
	import type { SliderRootProps } from "#lib/components/slider/slider-types.js";

	let { thumbs = 1, ...props }: SliderRootProps & { thumbs?: number } = $props();
</script>

<form data-testid="form">
	<Field.Root name="volume">
		<Slider.Root data-testid="root" {...props}>
			<Slider.Control>
				{#each { length: thumbs }, index (index)}
					<Slider.Thumb {index} />
				{/each}
			</Slider.Control>
		</Slider.Root>
	</Field.Root>
	<button type="reset">Reset</button>
</form>
