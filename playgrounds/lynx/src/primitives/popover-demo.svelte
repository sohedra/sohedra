<script lang="ts">
	import { Popover } from "@sohedra/primitives-lynx/popover";

	let lastChange = $state("none");
	const button = "margin-top: 12px; padding: 12px; border-radius: 8px; background-color: #ff3e00";
	const popup = "width: 220px; padding: 16px; border-radius: 12px; background-color: #ffffff";
</script>

<text>Last change: {lastChange}</text>
<Popover.Root
	onOpenChange={(open, { reason }) => (lastChange = `${open ? "opened" : "closed"} by ${reason}`)}
>
	<Popover.Trigger style={button}
		><text style="color: #ffffff">Open the popover</text></Popover.Trigger
	>
	<Popover.Portal>
		<Popover.Backdrop class="fades" style="background-color: rgba(0, 0, 0, 0.3)" />
		<Popover.Positioner side="bottom" sideOffset={8}>
			<Popover.Popup class="fades" style={popup}>
				<Popover.Title><text style="font-weight: bold">Notifications</text></Popover.Title>
				<Popover.Description><text>You are all caught up.</text></Popover.Description>
				<Popover.Root>
					<Popover.Trigger style={button}
						><text style="color: #ffffff">Open a nested one</text></Popover.Trigger
					>
					<Popover.Portal>
						<Popover.Positioner side="bottom" sideOffset={8}>
							<Popover.Popup style={`${popup}; background-color: #fde68a`}
								><text>Nested</text></Popover.Popup
							>
						</Popover.Positioner>
					</Popover.Portal>
				</Popover.Root>
				<Popover.Close style={button}><text style="color: #ffffff">Close</text></Popover.Close>
			</Popover.Popup>
		</Popover.Positioner>
	</Popover.Portal>
</Popover.Root>

<style>
	:global(.fades) {
		opacity: 1;
		transition: opacity 200ms ease-out;
	}
	:global(.fades.ui-starting-style),
	:global(.fades.ui-ending-style) {
		opacity: 0;
	}
</style>
