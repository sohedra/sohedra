<script lang="ts">
	import {
		DirectionProvider,
		Progress,
		type ProgressIndicatorProps,
		type ProgressRootProps,
		type TextDirection,
	} from "../../../../src/index.js";

	let {
		root,
		indicator = {},
		direction,
		asks = false,
	}: {
		log?: string[];
		root: ProgressRootProps;
		indicator?: Partial<ProgressIndicatorProps>;
		direction?: TextDirection;
		/** Whether the app words the value itself. */
		asks?: boolean;
	} = $props();
</script>

{#snippet words({
	formattedValue,
	value,
}: {
	formattedValue: string | null;
	value: number | null;
})}{formattedValue}={String(value)}{/snippet}

<DirectionProvider {direction}>
	<Progress.Root id="root" width="50%" {...root}>
		<Progress.Label><text>Upload</text></Progress.Label>
		<Progress.Track id="track" height={1} backgroundColor="gray">
			<Progress.Indicator id="indicator" backgroundColor="green" {...indicator}>
				<box width={1}><text>&gt;</text></box>
			</Progress.Indicator>
		</Progress.Track>
		<Progress.Value id="value" children={asks ? words : undefined} />
	</Progress.Root>
</DirectionProvider>
