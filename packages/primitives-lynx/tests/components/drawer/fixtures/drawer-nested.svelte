<script lang="ts">
	import { Dialog, Drawer, keepPage } from "../../../../src/index.js";

	let {
		log = [],
		hasInner = true,
		forceRender = false,
	}: {
		log?: string[];
		hasInner?: boolean;
		/** On the inner drawer's backdrop. */
		forceRender?: boolean;
	} = $props();

	const heard =
		(name: string) =>
		(open: boolean, { reason }: { reason: string }) =>
			void log.push(`${name} ${open ? "open" : "close"} ${reason}`);
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<Drawer.Root onOpenChange={heard("outer")}>
		<Drawer.Trigger data-testid="trigger"><text>Settings</text></Drawer.Trigger>
		<Drawer.Portal>
			<Drawer.Backdrop data-testid="backdrop" />
			<Drawer.Viewport data-testid="viewport">
				<Drawer.Popup data-testid="popup">
					<text data-testid="title">Settings</text>
					{#if hasInner}
						<Drawer.Root onOpenChange={heard("inner")}>
							<Drawer.Trigger data-testid="more"><text>More</text></Drawer.Trigger>
							<Drawer.Portal>
								<Drawer.Backdrop data-testid="inner backdrop" {forceRender} />
								<Drawer.Viewport data-testid="inner viewport">
									<Drawer.Popup data-testid="inner popup">
										<text data-testid="inner title">More</text>
										<Drawer.Root onOpenChange={heard("third")}>
											<Drawer.Trigger data-testid="most"><text>Most</text></Drawer.Trigger>
											<Drawer.Portal>
												<Drawer.Viewport>
													<Drawer.Popup data-testid="third popup">
														<text data-testid="third title">Most</text>
													</Drawer.Popup>
												</Drawer.Viewport>
											</Drawer.Portal>
										</Drawer.Root>
										<Drawer.Close data-testid="inner close"><text>Back</text></Drawer.Close>
									</Drawer.Popup>
								</Drawer.Viewport>
							</Drawer.Portal>
						</Drawer.Root>
					{/if}
					<Dialog.Root onOpenChange={heard("dialog")}>
						<Dialog.Trigger data-testid="ask"><text>Reset</text></Dialog.Trigger>
						<Dialog.Portal>
							<Dialog.Popup data-testid="dialog"><text>Reset all?</text></Dialog.Popup>
						</Dialog.Portal>
					</Dialog.Root>
				</Drawer.Popup>
			</Drawer.Viewport>
		</Drawer.Portal>
	</Drawer.Root>
</scroll-view>
