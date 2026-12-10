<!-- A drawer as a page renders it, for the axe checks: provider, indent and its background, swipe
  area, trigger, virtual keyboard provider, backdrop, viewport, popup with content, title,
  description and close, and an optional nested drawer. -->
<script lang="ts">
	import { Drawer } from "#lib/components/drawer/index.js";

	let { nested = false, modal = true }: { nested?: boolean; modal?: boolean } = $props();
</script>

<Drawer.Provider>
	<Drawer.IndentBackground />
	<Drawer.Indent>
		<main>
			<h1>Orders</h1>
			<Drawer.Root {modal}>
				<Drawer.SwipeArea />
				<Drawer.Trigger>Filters</Drawer.Trigger>
				<Drawer.VirtualKeyboardProvider>
					<Drawer.Portal>
						<Drawer.Backdrop />
						<Drawer.Viewport>
							<Drawer.Popup>
								<Drawer.Content>
									<Drawer.Title>Filters</Drawer.Title>
									<Drawer.Description>Narrow the order list.</Drawer.Description>
									<label>Customer <input /></label>
									{#if nested}
										<Drawer.Root>
											<Drawer.Trigger>More filters</Drawer.Trigger>
											<Drawer.Portal>
												<Drawer.Viewport>
													<Drawer.Popup>
														<Drawer.Title>More filters</Drawer.Title>
														<Drawer.Close>Done</Drawer.Close>
													</Drawer.Popup>
												</Drawer.Viewport>
											</Drawer.Portal>
										</Drawer.Root>
									{/if}
									<Drawer.Close>Close</Drawer.Close>
								</Drawer.Content>
							</Drawer.Popup>
						</Drawer.Viewport>
					</Drawer.Portal>
				</Drawer.VirtualKeyboardProvider>
			</Drawer.Root>
		</main>
	</Drawer.Indent>
</Drawer.Provider>
