<!--
  @component
  A menu item that works like a radio button in a given group. Renders a `<box>` element.
-->
<script lang="ts">
	import { createChangeEventDetails, REASONS } from "@sohedra/primitives-core/foundation/kernel";
	import { MenuRadioItemStore } from "@sohedra/primitives-core/menu";

	import type { PressEvent } from "../../foundation/button/index.js";
	import { mergePropsN, Part, type OpenTUITypes } from "../../foundation/kernel/index.js";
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
	const store = new MenuRadioItemStore<OpenTUITypes>(() => ({ value, disabled, closeOnClick }), {
		menu,
		contextMenu: null,
		group: MenuRadioGroupContext.get("Menu.RadioItem"),
	});
	MenuRadioItemContext.set(store);

	// 3. Shared behaviours
	const item = useMenuItemWiring(menu, store.item, () => ({ label }));

	// 4. Own wiring
	// A press selects the item's value.
	function onPress(event: PressEvent) {
		const details = createChangeEventDetails<
			typeof REASONS.itemPress,
			{ preventUnmountOnClose(): void },
			OpenTUITypes
		>(REASONS.itemPress, event, undefined, { preventUnmountOnClose() {} });
		store.select(details);
	}
	const own = mergePropsN([item.props, { onPress }]);
</script>

{#if item.isVisible}
	<Part bind:ref state={store.state} {...own} user={rest} after={item.after} />
{/if}
