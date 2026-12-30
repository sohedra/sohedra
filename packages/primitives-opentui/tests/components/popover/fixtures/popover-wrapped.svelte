<script lang="ts">
	import { Button, Popover, Toolbar } from "../../../../src/index.js";
	import PopoverButton from "./popover-button.svelte";

	let { log = [], disabled = false }: { log?: string[]; disabled?: boolean } = $props();
</script>

<box width="100%" height="100%" alignItems="flex-start">
	<Toolbar.Root gap={1}>
		<Toolbar.Button id="bold"><text>Bold</text></Toolbar.Button>
		<Popover.Root onOpenChange={(open, { reason }) => void log.push(`${open}:${reason}`)}>
			<Toolbar.Button {disabled}>
				{#snippet render({ props })}
					<Popover.Trigger {...props} id="color" {disabled}><text>Color</text></Popover.Trigger>
				{/snippet}
			</Toolbar.Button>
			<Popover.Portal>
				<Popover.Positioner align="start">
					<Popover.Popup id="popup" border>
						<Button id="red"><text>Red</text></Button>
						<Popover.Close id="done" onPress={() => void log.push("saved")}>
							{#snippet render({ props, children })}
								<PopoverButton {...props}>{@render children?.()}</PopoverButton>
							{/snippet}
							<text>Done</text>
						</Popover.Close>
					</Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
		<Toolbar.Button id="link"><text>Link</text></Toolbar.Button>
	</Toolbar.Root>
</box>
