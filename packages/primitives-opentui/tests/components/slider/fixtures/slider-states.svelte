<script lang="ts">
	import { Button, Slider, type SliderRootProps } from "../../../../src/index.js";

	let {
		log = [],
		told,
		root = {},
	}: {
		log?: string[];
		/** By part: the state it was given last. */
		told: Record<string, object>;
		root?: SliderRootProps;
	} = $props();

	function tell(part: string, state: object) {
		told[part] = { ...state };
		return "";
	}
</script>

<Slider.Root {...root}>
	{#snippet children({ state })}
		<text>{tell("Root", state)}</text>
		<Slider.Label id="own label" flexDirection="row" gap={1}>
			{#snippet children({ state: label })}
				<text>{tell("Label", label)}Level</text>
				<Button id="help" onPress={() => void log.push("help")}><text>?</text></Button>
			{/snippet}
		</Slider.Label>
		<Slider.Value id="shown">
			{#snippet children({ formattedValues, values, state: value })}
				{tell("Value", value)}{formattedValues.join(" to ")}, a sum of
				{values.reduce((sum, one) => sum + one)}
			{/snippet}
		</Slider.Value>
		<Slider.Control id="control" width={11} height={1}>
			{#snippet children({ state: control })}
				<text>{tell("Control", control)}</text>
				<Slider.Track width="100%" height="100%">
					{#snippet children({ state: track })}
						<text>{tell("Track", track)}</text>
						<Slider.Indicator>
							{#snippet children({ state: indicator })}
								<text>{tell("Indicator", indicator)}</text>
							{/snippet}
						</Slider.Indicator>
						<Slider.Thumb id="thumb 0">
							{#snippet children({ state: thumb })}<text>{tell("Thumb", thumb)}0</text>{/snippet}
						</Slider.Thumb>
						{#if state.values.length > 1}
							<Slider.Thumb id="thumb 1"><text>1</text></Slider.Thumb>
						{/if}
					{/snippet}
				</Slider.Track>
			{/snippet}
		</Slider.Control>
	{/snippet}
</Slider.Root>
