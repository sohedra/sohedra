<!-- A volume in a form with a thumb for each value, and what the form was sent. -->
<script lang="ts">
	import {
		Button,
		DirectionProvider,
		Field,
		Form,
		Slider,
		type SliderRootProps,
		type SliderThumbProps,
	} from "../../../../src/index.js";

	let {
		value = $bindable(),
		defaultValue = 0,
		thumb = {},
		direction,
		...root
	}: SliderRootProps & { thumb?: SliderThumbProps; direction?: "ltr" | "rtl" } = $props();

	let sent = $state("nothing");
	const thumbs = $derived([value ?? defaultValue].flat().length);
</script>

<Form onFormSubmit={(values) => (sent = JSON.stringify(values))}>
	<Field.Root name="volume">
		<DirectionProvider {direction}>
			<Slider.Root id="root" bind:value {defaultValue} {...root}>
				<Slider.Label id="label"><text>Volume</text></Slider.Label>
				<Slider.Value id="value" />
				<Slider.Control
					id="control"
					width={root.orientation === "vertical" ? 1 : 11}
					height={root.orientation === "vertical" ? 11 : 1}
				>
					<Slider.Track id="track" width="100%" height="100%">
						<Slider.Indicator id="indicator" backgroundColor="#0000ff" />
						{#each { length: thumbs }, index (index)}
							<Slider.Thumb id={`thumb-${index}`} width={1} height={1} {...thumb}
								><text>{index}</text></Slider.Thumb
							>
						{/each}
					</Slider.Track>
				</Slider.Control>
			</Slider.Root>
		</DirectionProvider>
	</Field.Root>
	<Button id="submit" type="submit"><text>Send</text></Button>
	<Button id="reset" type="reset"><text>Clear</text></Button>
</Form>
<text id="sent">{sent}</text>
