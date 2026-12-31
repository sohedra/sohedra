<script lang="ts">
	import { Drawer, type DrawerSnapPoint } from "@sohedra/primitives-lynx/drawer";

	let last = $state("none");
	let snapPoint: DrawerSnapPoint | null | undefined = $state(0.5);
	const hear =
		(name: string) =>
		(open: boolean, { reason }: { reason: string }) =>
			(last = `${name} ${open ? "opened" : "closed"} by ${reason}`);
	const button =
		"margin-top: 12px; padding: 12px; border-radius: 8px; background-color: #f5f5f5; border: 1px solid #d4d4d4";
	const dim = "background-color: rgba(0, 0, 0, 0.3)";
	const atBottom = "display: flex; flex-direction: column; justify-content: flex-end";
	const sheet = "padding: 20px 20px 48px; border-radius: 16px 16px 0 0; background-color: #ffffff";
</script>

<Drawer.Provider>
	<Drawer.Indent class="indent">
		<text>{last}</text>

		<Drawer.Root onOpenChange={hear("Sheet")}>
			<Drawer.Trigger style={button}><text>Sheet</text></Drawer.Trigger>
			<Drawer.Portal>
				<Drawer.Backdrop class="fades" style={dim} />
				<Drawer.Viewport style={atBottom}>
					<Drawer.Popup class="drawer" style={sheet}>
						<Drawer.Title><text style="font-weight: bold">Sheet</text></Drawer.Title>
						<input placeholder="Name" style="height: 44px; border-bottom: 1px solid #a3a3a3" />
						<Drawer.Root onOpenChange={hear("Nested")}>
							<Drawer.Trigger style={button}><text>Nested</text></Drawer.Trigger>
							<Drawer.Portal>
								<Drawer.Viewport style={atBottom}>
									<Drawer.Popup class="drawer" style={`${sheet}; background-color: #fde68a`}>
										<Drawer.Title><text>Nested</text></Drawer.Title>
										<Drawer.Close style={button}><text>Back</text></Drawer.Close>
									</Drawer.Popup>
								</Drawer.Viewport>
							</Drawer.Portal>
						</Drawer.Root>
						<Drawer.Close style={button}><text>Done</text></Drawer.Close>
					</Drawer.Popup>
				</Drawer.Viewport>
			</Drawer.Portal>
		</Drawer.Root>

		<Drawer.Root onOpenChange={hear("Snap points")} snapPoints={[0.5, 1]} bind:snapPoint>
			<Drawer.Trigger style={button}><text>Snap points</text></Drawer.Trigger>
			<Drawer.Portal>
				<Drawer.Backdrop class="fades" style={dim} />
				<Drawer.Viewport style={atBottom}>
					<Drawer.Popup class="drawer" style={`${sheet}; height: 90vh`}>
						<Drawer.Title><text style="font-weight: bold">At {snapPoint}</text></Drawer.Title>
						<view
							style={button}
							accessibility-element={true}
							accessibility-traits="button"
							accessibility-label="Move"
							ontap={() => (snapPoint = snapPoint === 1 ? 0.5 : 1)}
						>
							<text>Move</text>
						</view>
						<Drawer.Close style={button}><text>Done</text></Drawer.Close>
					</Drawer.Popup>
				</Drawer.Viewport>
			</Drawer.Portal>
		</Drawer.Root>

		<Drawer.Root onOpenChange={hear("Side")} swipeDirection="right">
			<Drawer.Trigger style={button}><text>Side</text></Drawer.Trigger>
			<Drawer.Portal>
				<Drawer.Backdrop class="fades" style={dim} />
				<Drawer.Viewport style="display: flex; flex-direction: row; justify-content: flex-end">
					<Drawer.Popup
						class="drawer"
						style="width: 260px; padding: 64px 20px; background-color: #ffffff"
					>
						<Drawer.Title><text style="font-weight: bold">Side</text></Drawer.Title>
						<Drawer.Close style={button}><text>Done</text></Drawer.Close>
					</Drawer.Popup>
				</Drawer.Viewport>
			</Drawer.Portal>
		</Drawer.Root>
	</Drawer.Indent>
</Drawer.Provider>

<style>
	:global(.fades) {
		opacity: var(--drawer-swipe-remaining);
		transition: opacity 250ms ease-out;
	}
	:global(.fades.ui-starting-style),
	:global(.fades.ui-ending-style) {
		opacity: 0;
	}
	:global(.indent) {
		transform: scale(1);
		transition: transform 250ms ease-out;
	}
	:global(.indent.ui-active) {
		transform: scale(0.95);
	}
	:global(.drawer) {
		transform: translateY(calc(var(--drawer-snap-point-offset) + var(--drawer-swipe-movement-y)));
		transition: transform 250ms ease-out;
	}
	:global(.drawer.ui-starting-style),
	:global(.drawer.ui-ending-style) {
		transform: translateY(100%);
	}
	:global(.drawer.ui-swipe-direction-right) {
		transform: translateX(var(--drawer-swipe-movement-x));
	}
	:global(.drawer.ui-swipe-direction-right.ui-starting-style),
	:global(.drawer.ui-swipe-direction-right.ui-ending-style) {
		transform: translateX(100%);
	}
</style>
