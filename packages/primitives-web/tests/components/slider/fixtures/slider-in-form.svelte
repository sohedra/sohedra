<!--
  A slider (one thumb, or a range) named in a native form with a reset button, optionally inside a
  Field (which marks it dirty): the demo has no form to reset.
-->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import { Slider } from "#lib/components/slider/index.js";
	import type { SliderControlProps, SliderRootProps } from "#lib/components/slider/slider-types.js";

	let {
		thumbs = 1,
		controlProps = {},
		...props
	}: SliderRootProps & {
		thumbs?: number;
		controlProps?: SliderControlProps & { "data-testid"?: string };
	} = $props();
</script>

<form data-testid="form">
	<Field.Root name="volume">
		<Slider.Root data-testid="root" {...props}>
			<Slider.Control {...controlProps}>
				{#each { length: thumbs }, index (index)}
					<Slider.Thumb {index} />
				{/each}
			</Slider.Control>
		</Slider.Root>
	</Field.Root>
	<button type="reset">Reset</button>
</form>
