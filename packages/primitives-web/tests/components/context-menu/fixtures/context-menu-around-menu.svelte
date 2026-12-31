<!-- An ordinary menu in the area of a context menu. -->
<script lang="ts">
	import { ContextMenu } from "#lib/components/context-menu/index.js";
	import { Menu } from "#lib/components/menu/index.js";

	let { onItemClick }: { onItemClick: (item: string) => void } = $props();
</script>

<ContextMenu.Root>
	<ContextMenu.Trigger>
		<Menu.Root>
			<Menu.Trigger data-testid="trigger">File</Menu.Trigger>
			<Menu.Portal>
				<Menu.Positioner>
					<Menu.Popup data-testid="menu">
						<Menu.Item data-testid="item" onclick={() => onItemClick("item")}>Open</Menu.Item>
						<Menu.CheckboxItem
							closeOnClick
							data-testid="checkbox item"
							onclick={() => onItemClick("checkbox item")}
						>
							Wrap
						</Menu.CheckboxItem>
						<Menu.RadioGroup>
							<Menu.RadioItem
								closeOnClick
								value="large"
								data-testid="radio item"
								onclick={() => onItemClick("radio item")}
							>
								Large
							</Menu.RadioItem>
						</Menu.RadioGroup>
						<Menu.SubmenuRoot defaultOpen>
							<Menu.SubmenuTrigger>Recent</Menu.SubmenuTrigger>
							<Menu.Portal>
								<Menu.Positioner>
									<Menu.Popup>
										<Menu.Item
											data-testid="submenu item"
											onclick={() => onItemClick("submenu item")}
										>
											notes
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
