<!--
  A DirectionProvider of `direction` around two tabs and a popover placed on its inline end. The
  tabs' `flexDirection` is the user's when given.
-->
<script lang="ts">
	import {
		DirectionProvider,
		type TextDirection,
	} from "../../../../src/components/direction-provider/index.js";
	import { Popover, Tabs } from "../../../../src/index.js";

	let { direction, flexDirection }: { direction?: TextDirection; flexDirection?: "row" } = $props();
</script>

<DirectionProvider {direction}>
	<box width="100%" height="100%">
		<Tabs.Root defaultValue="one">
			<Tabs.List width={9} gap={1} {...flexDirection ? { flexDirection } : {}}>
				<Tabs.Tab id="one" value="one"><text>One</text></Tabs.Tab>
				<Tabs.Tab id="two" value="two"><text>Two</text></Tabs.Tab>
			</Tabs.List>
		</Tabs.Root>
		<Popover.Root defaultOpen>
			<Popover.Trigger position="absolute" left={10} top={2}><text>Open</text></Popover.Trigger>
			<Popover.Portal>
				<Popover.Positioner side="inline-end" collisionPadding={0}>
					<Popover.Popup><text>pop</text></Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
	</box>
</DirectionProvider>
