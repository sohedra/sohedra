<!--
  The command palette: a filterable menu kept open inside a dialog. The original wraps the list
  in a ScrollArea, which Sohedra doesn't have yet: plain elements stand in for it.
-->
<script lang="ts">
	import { Dialog } from "#lib/components/dialog/index.js";
	import { Menu } from "#lib/components/menu/index.js";

	let open = $state(false);
</script>

<Dialog.Root bind:open>
	<Dialog.Trigger>Open palette</Dialog.Trigger>
	<Dialog.Portal>
		<Dialog.Popup aria-label="Command palette">
			<Menu.FilterProvider autoHighlight="always">
				<Menu.Root open>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.Input aria-label="Search commands" />
								<Dialog.Close>Close palette</Dialog.Close>
								<div style="overflow: auto">
									<div>
										<Menu.List>
											<Menu.Group>
												<Menu.GroupLabel>Suggestions</Menu.GroupLabel>
												<Menu.Item>Linear</Menu.Item>
												<Menu.Item>Figma</Menu.Item>
											</Menu.Group>
										</Menu.List>
									</div>
								</div>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			</Menu.FilterProvider>
		</Dialog.Popup>
	</Dialog.Portal>
</Dialog.Root>
