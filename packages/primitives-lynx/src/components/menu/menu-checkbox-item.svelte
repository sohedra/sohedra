<!--
  @component
  A menu item that toggles a setting on or off. Renders a `<view>` element.
-->
<script lang="ts">
	import {
		bound,
		createChangeEventDetails,
		REASONS,
	} from "@sohedra/primitives-core/foundation/kernel";
	import { MenuCheckboxItemStore } from "@sohedra/primitives-core/menu";

	import type { PressEvent } from "../../foundation/button/index.js";
	import { mergePropsN, Part, type LynxTypes } from "../../foundation/kernel/index.js";
	import { menuCheckedStateMapping } from "./menu-attributes.js";
	import { MenuCheckboxItemContext, MenuRootContext } from "./menu-context.js";
	import { useMenuItemWiring } from "./menu-item-wiring.svelte.js";
	import type { MenuCheckboxItemProps } from "./menu-types.js";

	// 1. Props
	let {
		label,
		checked = $bindable(),
		defaultChecked,
		onCheckedChange,
		disabled = false,
		closeOnClick = false,
		ref = $bindable(null),
		...rest
	}: MenuCheckboxItemProps = $props();

	// 2. Store and context
	const menu = MenuRootContext.get("Menu.CheckboxItem");
	const store = new MenuCheckboxItemStore<LynxTypes>(
		() => ({ disabled, closeOnClick, defaultChecked, onCheckedChange }),
		{
			checked: bound(
				() => checked,
				(next) => (checked = next),
			),
			menu,
			contextMenu: menu.contextMenu,
		},
	);
	MenuCheckboxItemContext.set(store);

	// 3. Shared behaviours
	const item = useMenuItemWiring(menu, store.item, () => ({ label, selected: store.checked }));

	// 4. Own wiring
	// A press toggles the item.
	function ontap(event: PressEvent) {
		const details = createChangeEventDetails<
			typeof REASONS.itemPress,
			{ preventUnmountOnClose(): void },
			LynxTypes
		>(REASONS.itemPress, event, undefined, { preventUnmountOnClose() {} });
		store.toggle(details);
	}
	const own = mergePropsN([item.props, { ontap }]);
</script>

{#if item.isVisible}
	<Part
		bind:ref
		state={store.state}
		attrs={menuCheckedStateMapping}
		accessibility-label={label}
		{...own}
		user={rest}
		after={item.after}
	/>
{/if}
