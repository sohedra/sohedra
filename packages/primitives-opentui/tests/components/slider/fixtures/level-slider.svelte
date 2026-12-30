<script lang="ts">
	import {
		Slider,
		type SliderControlProps,
		type SliderLabelProps,
		type SliderRootProps,
		type SliderThumbProps,
		type SliderThumbState,
		type SliderValueProps,
	} from "../../../../src/index.js";

	let {
		value = $bindable(),
		thumbs = [{}],
		label = {},
		shown = {},
		control = {},
		hasControl = true,
		isLabelInside = false,
		...root
	}: SliderRootProps & {
		/** The props of each thumb. */
		thumbs?: Partial<SliderThumbProps>[];
		label?: SliderLabelProps;
		shown?: SliderValueProps;
		control?: SliderControlProps;
		hasControl?: boolean;
		/** Whether the control has a label on its track. */
		isLabelInside?: boolean;
	} = $props();

	const vertical = $derived(root.orientation === "vertical");
	const markOf = (state: SliderThumbState, index: number) =>
		state.disabled ? "x" : state.activeThumbIndex === index ? "●" : String(index);
</script>

<Slider.Root id="slider" bind:value {...root}>
	<box flexDirection="row" gap={1}>
		<Slider.Label id="own label" {...label}><text>Level</text></Slider.Label>
		<Slider.Value id="shown" {...shown} />
	</box>
	{#if hasControl}
		<Slider.Control id="control" width={vertical ? 1 : 11} height={vertical ? 11 : 1} {...control}>
			<Slider.Track id="track" width="100%" height="100%" backgroundColor="#333333">
				<Slider.Indicator id="indicator" backgroundColor="#0000ff" />
				{#each thumbs as thumb, index (index)}
					<Slider.Thumb id={`thumb ${index}`} {...thumb}>
						{#snippet children({ state })}<text>{markOf(state, index)}</text>{/snippet}
					</Slider.Thumb>
				{/each}
			</Slider.Track>
			{#if isLabelInside}
				<Slider.Label id="inner label" position="absolute" left={5}><text>dB</text></Slider.Label>
			{/if}
		</Slider.Control>
	{/if}
</Slider.Root>
