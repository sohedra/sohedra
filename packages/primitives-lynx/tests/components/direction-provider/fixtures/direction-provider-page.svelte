<script lang="ts">
	import {
		DirectionProvider,
		keepPage,
		Popover,
		Radio,
		RadioGroup,
		type TextDirection,
	} from "../../../../src/index.js";
	import DirectionProviderProbe from "./direction-provider-probe.svelte";

	let {
		direction,
		quoteDirection = "ltr",
	}: { direction?: TextDirection; quoteDirection?: TextDirection } = $props();
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<DirectionProviderProbe name="outside" />
	<DirectionProvider {direction}>
		<DirectionProviderProbe name="article" />
		<DirectionProvider direction={quoteDirection}>
			<DirectionProviderProbe name="quote" />
		</DirectionProvider>
		<RadioGroup defaultValue="b">
			{#each ["a", "b", "c"] as size (size)}
				<Radio.Root value={size} data-testid={size}><text>{size}</text></Radio.Root>
			{/each}
		</RadioGroup>
		<Popover.Root>
			<Popover.Trigger data-testid="trigger"><text>Share</text></Popover.Trigger>
			<Popover.Portal>
				<Popover.Positioner data-testid="positioner" side="inline-end">
					<Popover.Popup><DirectionProviderProbe name="popup" /></Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
	</DirectionProvider>
</scroll-view>
