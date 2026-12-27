<!-- A volume in a form with a thumb for each value, and what the form was sent. `finger` is where a test puts the finger. -->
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
		validate,
		...root
	}: SliderRootProps & {
		thumb?: SliderThumbProps;
		direction?: "ltr" | "rtl";
		validate?: () => null;
	} = $props();

	let sent = $state("nothing");
	const thumbs = $derived([value ?? defaultValue].flat().length);
</script>

<Form onFormSubmit={(values) => (sent = JSON.stringify(values))}>
	<Field.Root name="volume" validationMode="onBlur" {validate}>
		<DirectionProvider {direction}>
			<Slider.Root data-testid="root" bind:value {defaultValue} {...root}>
				<Slider.Label data-testid="label"><text>Volume</text></Slider.Label>
				<Slider.Value data-testid="value" />
				<Slider.Control data-testid="control">
					<Slider.Track data-testid="track">
						<Slider.Indicator data-testid="indicator" />
						{#each { length: thumbs }, index (index)}
							<Slider.Thumb data-testid={`thumb-${index}`} {...thumb}></Slider.Thumb>
						{/each}
						<view data-testid="finger"></view>
					</Slider.Track>
				</Slider.Control>
			</Slider.Root>
		</DirectionProvider>
	</Field.Root>
	<Button data-testid="submit" type="submit"><text>Send</text></Button>
	<Button data-testid="reset" type="reset"><text>Clear</text></Button>
</Form>
<text data-testid="sent">{sent}</text>
