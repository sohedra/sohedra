<!-- A popover that opens on hover, two cells away from its trigger, over a screen-wide box. -->
<script lang="ts">
	import { Popover, type PopoverTriggerProps } from "../../../../src/index.js";

	let { log = [], trigger = {} }: { log?: string[]; trigger?: PopoverTriggerProps } = $props();
</script>

<box width="100%" height="100%">
	<Popover.Root onOpenChange={(open, { reason }) => void log.push(`${open}:${reason}`)}>
		<Popover.Trigger
			id="trigger"
			position="absolute"
			left={4}
			top={4}
			width={8}
			openOnHover
			delay={0}
			{...trigger}><text>Account</text></Popover.Trigger
		>
		<Popover.Portal>
			<Popover.Backdrop id="backdrop" />
			<Popover.Positioner side="right" sideOffset={2}>
				<Popover.Popup id="popup" width={12} height={3}><text>Sign out</text></Popover.Popup>
			</Popover.Positioner>
		</Popover.Portal>
	</Popover.Root>
</box>
