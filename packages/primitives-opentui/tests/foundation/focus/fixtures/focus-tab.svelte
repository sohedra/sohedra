<!-- A popover one Tab goes through: with a trigger that may go off, or without one, or around another. -->
<script lang="ts">
	import { Button, Popover, type PopoverRootProps } from "../../../../src/index.js";

	let {
		hasTrigger = true,
		triggerOff = false,
		nested = false,
		keeps = false,
		...root
	}: {
		hasTrigger?: boolean;
		triggerOff?: boolean;
		nested?: boolean;
		/** Whether the popover stays mounted once it closes. */
		keeps?: boolean;
	} & PopoverRootProps = $props();
</script>

{#snippet inside(name: string)}
	<Button id={`${name}-1`}><text>1</text></Button>
	<Button id={`${name}-2`}><text>2</text></Button>
{/snippet}

<Button id="before"><text>Before</text></Button>
<Popover.Root
	{...root}
	onOpenChange={(open, details) => {
		if (!open && keeps) details.preventUnmountOnClose();
	}}
>
	{#if hasTrigger}
		<Popover.Trigger id="trigger" disabled={triggerOff}><text>Open</text></Popover.Trigger>
	{/if}
	<Popover.Portal>
		<Popover.Positioner side="right">
			<Popover.Popup id="outer">
				{@render inside("outer")}
				{#if nested}
					<Popover.Root defaultOpen modal>
						<Popover.Trigger id="inner-trigger"><text>More</text></Popover.Trigger>
						<Popover.Portal>
							<Popover.Positioner>
								<Popover.Popup id="inner">
									{@render inside("inner")}
									<Popover.Close id="inner-close"><text>x</text></Popover.Close>
								</Popover.Popup>
							</Popover.Positioner>
						</Popover.Portal>
					</Popover.Root>
				{/if}
				<Popover.Close id="outer-close"><text>x</text></Popover.Close>
			</Popover.Popup>
		</Popover.Positioner>
	</Popover.Portal>
</Popover.Root>
<Button id="after"><text>After</text></Button>
