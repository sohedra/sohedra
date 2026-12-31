<!-- A file with a menu of its own on a page that has a context menu. -->
<script lang="ts">
	import { ContextMenu, keepPage, Menu } from "../../../../src/index.js";

	let { log = [] }: { log?: string[] } = $props();
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<ContextMenu.Root onOpenChange={(open) => void log.push(`context menu ${open}`)}>
		<ContextMenu.Trigger data-testid="area">
			<Menu.Root onOpenChange={(open) => void log.push(`menu ${open}`)}>
				<Menu.Trigger data-testid="trigger"><text>File</text></Menu.Trigger>
				<Menu.Portal>
					<Menu.Positioner>
						<Menu.Popup data-testid="popup">
							<Menu.Item label="Open" data-testid="Open" ontap={() => void log.push("Open")}>
								<text>Open</text>
							</Menu.Item>
							<Menu.CheckboxItem
								closeOnClick
								label="Wrap"
								data-testid="Wrap"
								onCheckedChange={() => void log.push("Wrap")}
							>
								<text>Wrap</text>
							</Menu.CheckboxItem>
							<Menu.RadioGroup onValueChange={() => void log.push("Large")}>
								<Menu.RadioItem closeOnClick label="Large" value="large" data-testid="Large">
									<text>Large</text>
								</Menu.RadioItem>
							</Menu.RadioGroup>
							<Menu.SubmenuRoot defaultOpen>
								<Menu.SubmenuTrigger label="Recent"><text>Recent</text></Menu.SubmenuTrigger>
								<Menu.Portal>
									<Menu.Positioner>
										<Menu.Popup>
											<Menu.Item
												label="notes"
												data-testid="notes"
												ontap={() => void log.push("notes")}
											>
												<text>notes</text>
											</Menu.Item>
										</Menu.Popup>
									</Menu.Positioner>
								</Menu.Portal>
							</Menu.SubmenuRoot>
						</Menu.Popup>
					</Menu.Positioner>
				</Menu.Portal>
			</Menu.Root>
		</ContextMenu.Trigger>
	</ContextMenu.Root>
</scroll-view>
