<!--
  A DirectionProvider of `direction` around two tabs, the first underlined by the indicator, and a
  popover on its inline end, held open. The tabs' `flexDirection` is the user's when given. A press on
  the last row turns the direction around.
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
			<Tabs.List width={9} height={2} gap={1} {...flexDirection ? { flexDirection } : {}}>
				<Tabs.Tab id="one" value="one"><text>One</text></Tabs.Tab>
				<Tabs.Tab id="two" value="two"><text>Two</text></Tabs.Tab>
				<Tabs.Indicator top={1} height={1}><text>^^^</text></Tabs.Indicator>
			</Tabs.List>
		</Tabs.Root>
		<Popover.Root defaultOpen onOpenChange={(_open, details) => details.cancel()}>
			<Popover.Trigger position="absolute" left={10} top={2}><text>Open</text></Popover.Trigger>
			<Popover.Portal>
				<Popover.Positioner side="inline-end" collisionPadding={0}>
					<Popover.Popup><text>pop</text></Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
		<box
			position="absolute"
			left={0}
			top={7}
			width={5}
			height={1}
			onMouseDown={() => (direction = direction === "rtl" ? "ltr" : "rtl")}
		></box>
	</box>
</DirectionProvider>
