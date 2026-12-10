<!--
  A Tooltip inside a Popover's popup, which the demo can't nest: its trigger is the popup's first
  tabbable (`as: "trigger"`) or the popup's Popover.Close (`"close"`, `detached` keeping the closing
  popup mounted); `log` hears both popups' open changes.
-->
<script lang="ts">
	import { Popover } from "#lib/components/popover/index.js";
	import type {
		PopoverRootChangeEventDetails,
		PopoverRootProps,
	} from "#lib/components/popover/popover-types.js";
	import { Tooltip } from "#lib/components/tooltip/index.js";
	import type { TooltipTriggerProps } from "#lib/components/tooltip/tooltip-types.js";

	let {
		as = "trigger",
		detached = false,
		log = () => {},
		onOpenChange,
	}: {
		as?: "trigger" | "close";
		detached?: boolean;
		log?: (entry: string) => void;
		onOpenChange?: PopoverRootProps["onOpenChange"];
	} = $props();

	// svelte-ignore state_referenced_locally
	const handle = detached ? Popover.createHandle() : undefined;
	// svelte-ignore state_referenced_locally
	let open = $state(as === "close");

	function onPopoverOpenChange(next: boolean, details: PopoverRootChangeEventDetails) {
		log(`popover ${next}`);
		onOpenChange?.(next, details);
		if (detached && !next) {
			details.preventUnmountOnClose();
		}
	}
</script>

{#if detached}
	<Popover.Trigger {handle} id="trigger-1" style="width: 100px; height: 100px"
		>Trigger</Popover.Trigger
	>
{/if}
<Popover.Root
	bind:open
	{handle}
	triggerId={detached ? "trigger-1" : undefined}
	onOpenChange={onPopoverOpenChange}
	onOpenChangeComplete={(next) => log(`popover complete ${next}`)}
>
	{#if !detached}
		<Popover.Trigger id="trigger-1" data-testid="popover-trigger">Parent</Popover.Trigger>
	{/if}
	<Popover.Portal>
		<Popover.Positioner data-testid="positioner">
			<Popover.Popup data-testid="popup" style="width: 160px; height: 120px">
				{#if as === "trigger"}
					<Tooltip.Root onOpenChange={(next, details) => log(`tooltip ${next} ${details.reason}`)}>
						<Tooltip.Trigger data-testid="tooltip-trigger">Info</Tooltip.Trigger>
						<Tooltip.Portal>
							<Tooltip.Positioner>
								<Tooltip.Popup>More info</Tooltip.Popup>
							</Tooltip.Positioner>
						</Tooltip.Portal>
					</Tooltip.Root>
				{:else}
					<span>Content</span>
					<Popover.Close data-testid="close">
						{#snippet render({ props })}
							<Tooltip.Root>
								<!-- The close button's `id` may be `null`, which a trigger's `id` prop doesn't take. -->
								<Tooltip.Trigger {...props as TooltipTriggerProps}>Close</Tooltip.Trigger>
								<Tooltip.Portal>
									<Tooltip.Positioner>
										<Tooltip.Popup>Tooltip</Tooltip.Popup>
									</Tooltip.Positioner>
								</Tooltip.Portal>
							</Tooltip.Root>
						{/snippet}
					</Popover.Close>
				{/if}
			</Popover.Popup>
		</Popover.Positioner>
	</Popover.Portal>
</Popover.Root>
