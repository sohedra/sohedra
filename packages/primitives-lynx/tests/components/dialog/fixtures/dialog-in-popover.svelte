<script lang="ts">
	import { Dialog, keepPage, Popover } from "../../../../src/index.js";

	let { log = [] }: { log?: string[] } = $props();

	const heard =
		(name: string) =>
		(open: boolean, { reason }: { reason: string }) =>
			void log.push(`${name} ${open ? "open" : "close"} ${reason}`);
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<Popover.Root onOpenChange={heard("popover")}>
		<Popover.Trigger data-testid="trigger"><text>Account</text></Popover.Trigger>
		<Popover.Portal>
			<Popover.Positioner>
				<Popover.Popup data-testid="panel">
					<Dialog.Root onOpenChange={heard("dialog")}>
						<Dialog.Trigger data-testid="ask"><text>Sign out</text></Dialog.Trigger>
						<Dialog.Portal>
							<Dialog.Backdrop data-testid="backdrop" />
							<Dialog.Viewport data-testid="viewport">
								<Dialog.Popup data-testid="popup">
									<Dialog.Title><text>Sign out?</text></Dialog.Title>
									<Dialog.Close data-testid="close"><text>No</text></Dialog.Close>
								</Dialog.Popup>
							</Dialog.Viewport>
						</Dialog.Portal>
					</Dialog.Root>
				</Popover.Popup>
			</Popover.Positioner>
		</Popover.Portal>
	</Popover.Root>
</scroll-view>
