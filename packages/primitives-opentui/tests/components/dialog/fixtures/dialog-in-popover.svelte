<script lang="ts">
	import { Dialog, type DialogPortalProps, Popover } from "../../../../src/index.js";

	let {
		log = [],
		viewport = false,
		backdrop = true,
		portal = {},
	}: {
		log?: string[];
		viewport?: boolean;
		backdrop?: boolean;
		portal?: Partial<DialogPortalProps>;
	} = $props();

	const told = (name: string) => (open: boolean, details: { reason: string }) =>
		void log.push(`${name}:${open}:${details.reason}`);
</script>

{#snippet popup()}
	<Dialog.Popup id="popup" border>
		<Dialog.Close id="close"><text>Close</text></Dialog.Close>
	</Dialog.Popup>
{/snippet}

<box width="100%" height="100%" alignItems="flex-start">
	<Popover.Root onOpenChange={told("popover")}>
		<Popover.Trigger id="filters"><text>Filters</text></Popover.Trigger>
		<Popover.Portal>
			<Popover.Positioner align="start">
				<Popover.Popup id="panel" border>
					<text>Newest</text>
					<Dialog.Root onOpenChange={told("dialog")}>
						<Dialog.Trigger id="trigger"><text>Edit</text></Dialog.Trigger>
						<Dialog.Portal {...portal}>
							{#if backdrop}<Dialog.Backdrop />{/if}
							{#if viewport}
								<Dialog.Viewport>{@render popup()}</Dialog.Viewport>
							{:else}
								{@render popup()}
							{/if}
						</Dialog.Portal>
					</Dialog.Root>
				</Popover.Popup>
			</Popover.Positioner>
		</Popover.Portal>
	</Popover.Root>
</box>
