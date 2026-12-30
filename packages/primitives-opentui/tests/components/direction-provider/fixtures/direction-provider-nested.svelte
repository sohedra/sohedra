<script lang="ts">
	import { DirectionProvider, Popover, type TextDirection } from "../../../../src/index.js";
	import DirectionProviderProbe from "./direction-provider-probe.svelte";

	let { outer, inner }: { log?: string[]; outer?: TextDirection; inner?: TextDirection } = $props();
</script>

<box id="outside"><DirectionProviderProbe /></box>
<DirectionProvider direction={outer}>
	<box id="outer"><DirectionProviderProbe /></box>
	<DirectionProvider direction={inner}>
		<box id="inner"><DirectionProviderProbe /></box>
	</DirectionProvider>
	<Popover.Root defaultOpen>
		<Popover.Trigger><text>Open</text></Popover.Trigger>
		<Popover.Portal>
			<Popover.Positioner>
				<Popover.Popup id="popup"><DirectionProviderProbe /></Popover.Popup>
			</Popover.Positioner>
		</Popover.Portal>
	</Popover.Root>
</DirectionProvider>
