<script lang="ts">
	import {
		DirectionProvider,
		Meter,
		type MeterIndicatorProps,
		type MeterRootProps,
		type TextDirection,
	} from "../../../../src/index.js";

	let {
		root,
		indicator = {},
		direction,
		asks = false,
	}: {
		log?: string[];
		root: MeterRootProps;
		indicator?: Partial<MeterIndicatorProps>;
		direction?: TextDirection;
		/** Whether the app words the value itself. */
		asks?: boolean;
	} = $props();
</script>

{#snippet words({
	formattedValue,
	value,
}: {
	formattedValue: string;
	value: number;
})}{formattedValue}={value}{/snippet}

<DirectionProvider {direction}>
	<Meter.Root id="root" width="50%" {...root}>
		<Meter.Label><text>Upload</text></Meter.Label>
		<Meter.Track id="track" height={1} backgroundColor="gray">
			<Meter.Indicator id="indicator" backgroundColor="green" {...indicator}>
				<box width={1}><text>&gt;</text></box>
			</Meter.Indicator>
		</Meter.Track>
		<Meter.Value id="value" children={asks ? words : undefined} />
	</Meter.Root>
</DirectionProvider>
