<script lang="ts">
	import { Popover } from "@sohedra/primitives-opentui/popover";

	let lastChange = $state("none");
</script>

<Popover.Root
	onOpenChange={(open, { reason }) => (lastChange = `${open ? "opened" : "closed"} by ${reason}`)}
>
	<Popover.Trigger border focusedBorderColor="#FFFF00" alignSelf="flex-start"
		><text> Open the popover </text></Popover.Trigger
	>
	<Popover.Portal>
		<Popover.Positioner side="bottom" align="start">
			<Popover.Popup border backgroundColor="#1e293b" paddingLeft={1} paddingRight={1}>
				<Popover.Title><text>Notifications</text></Popover.Title>
				<Popover.Description><text>You are all caught up.</text></Popover.Description>
				<Popover.Close border focusedBorderColor="#FFFF00"><text>Close</text></Popover.Close>
			</Popover.Popup>
		</Popover.Positioner>
	</Popover.Portal>
</Popover.Root>
<text>Last change: {lastChange}</text>
