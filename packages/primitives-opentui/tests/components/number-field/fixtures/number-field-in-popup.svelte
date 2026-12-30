<script lang="ts">
	import { Dialog, NumberField, Popover } from "../../../../src/index.js";

	let { log = [], around = "popover" }: { log?: string[]; around?: "popover" | "dialog" } =
		$props();

	const told = (open: boolean, { reason }: { reason: string }) =>
		void log.push(`open ${open}:${reason}`);
</script>

{#snippet amount()}
	<NumberField.Root
		defaultValue={5}
		allowWheelScrub
		onValueCommitted={(value) => void log.push(`commit ${value}`)}
	>
		<NumberField.ScrubArea id="area"><text>Amount</text></NumberField.ScrubArea>
		<NumberField.Decrement id="less"><text>-</text></NumberField.Decrement>
		<NumberField.Input id="input" width={8} />
		<NumberField.Increment id="more"><text>+</text></NumberField.Increment>
	</NumberField.Root>
{/snippet}

{#if around === "popover"}
	<Popover.Root defaultOpen onOpenChange={told}>
		<Popover.Trigger id="trigger"><text>Filters</text></Popover.Trigger>
		<Popover.Portal>
			<Popover.Positioner align="start">
				<Popover.Popup id="popup" border>{@render amount()}</Popover.Popup>
			</Popover.Positioner>
		</Popover.Portal>
	</Popover.Root>
{:else}
	<Dialog.Root defaultOpen onOpenChange={told}>
		<Dialog.Portal>
			<Dialog.Backdrop />
			<Dialog.Popup id="popup" position="absolute" top={2} border>{@render amount()}</Dialog.Popup>
		</Dialog.Portal>
	</Dialog.Root>
{/if}
