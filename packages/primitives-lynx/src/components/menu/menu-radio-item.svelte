<!--
  @component
  A menu item that works like a radio button in a given group. Renders a `<view>` element.
-->
<script lang="ts">
	import { createChangeEventDetails, REASONS } from "@sohedra/primitives-core/foundation/kernel";
	import { MenuRadioItemStore } from "@sohedra/primitives-core/menu";

	import type { PressEvent } from "../../foundation/button/index.js";
	import { mergePropsN, Part, type LynxTypes } from "../../foundation/kernel/index.js";
	import { menuCheckedStateMapping } from "./menu-attributes.js";
	import { MenuRadioGroupContext, MenuRadioItemContext, MenuRootContext } from "./menu-context.js";
	import { useMenuItemWiring } from "./menu-item-wiring.svelte.js";
	import type { MenuRadioItemProps } from "./menu-types.js";

	// 1. Props
	let {
		value,
		label,
		disabled = false,
		closeOnClick = false,
		ref = $bindable(null),
		...rest
	}: MenuRadioItemProps = $props();

	// 2. Store and context
	const menu = MenuRootContext.get("Menu.RadioItem");
	const store = new MenuRadioItemStore<LynxTypes>(() => ({ value, disabled, closeOnClick }), {
		menu,
		contextMenu: menu.contextMenu,
		group: MenuRadioGroupContext.get("Menu.RadioItem"),
	});
	MenuRadioItemContext.set(store);

	// 3. Shared behaviours
	const item = useMenuItemWiring(menu, store.item, () => ({ label, selected: store.checked }));

	// 4. Own wiring
	// A press selects the item's value.
	function ontap(event: PressEvent) {
		const details = createChangeEventDetails<
			typeof REASONS.itemPress,
			{ preventUnmountOnClose(): void },
			LynxTypes
		>(REASONS.itemPress, event, undefined, { preventUnmountOnClose() {} });
		store.select(details);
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
