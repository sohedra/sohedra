<!-- A menu with plain items, a disabled item, a checkbox item, a radio group and a submenu. -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type { MenuRootProps } from "#lib/components/menu/menu-types.js";

	let {
		rootProps = {},
		open = $bindable(),
		onItemClick,
	}: {
		rootProps?: Partial<MenuRootProps>;
		open?: boolean;
		onItemClick?: (name: string) => void;
	} = $props();
</script>

<Menu.Root bind:open {...rootProps}>
	<Menu.Trigger data-testid="trigger">Toggle</Menu.Trigger>
	<Menu.Portal>
		<Menu.Positioner data-testid="positioner">
			<Menu.Popup data-testid="popup">
				<Menu.Item onclick={() => onItemClick?.("one")}>One</Menu.Item>
				<Menu.Item disabled>Two</Menu.Item>
				<Menu.Item onclick={() => onItemClick?.("three")}>Three</Menu.Item>
				<Menu.CheckboxItem data-testid="checkbox">
					<Menu.CheckboxItemIndicator data-testid="checkbox-indicator" />
					Check
				</Menu.CheckboxItem>
				<Menu.RadioGroup defaultValue="a">
					<Menu.GroupLabel>Letters</Menu.GroupLabel>
					<Menu.RadioItem value="a">Alpha</Menu.RadioItem>
					<Menu.RadioItem value="b">Beta</Menu.RadioItem>
				</Menu.RadioGroup>
				<Menu.Separator />
				<Menu.SubmenuRoot>
					<Menu.SubmenuTrigger data-testid="submenu-trigger">More</Menu.SubmenuTrigger>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup data-testid="submenu-popup">
								<Menu.Item>Nested one</Menu.Item>
								<Menu.Item>Nested two</Menu.Item>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.SubmenuRoot>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
