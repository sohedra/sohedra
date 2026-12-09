<!--
  @component
  A menu item that works like a radio button in a given group. Renders a `<div>` element.
-->
<script lang="ts">
	import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
	import { MenuRadioItemStore } from "@sohedra/primitives-core/menu";

	import {
		createChangeEventDetails,
		mergePropsN,
		Part,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import { ContextMenuRootContext } from "../context-menu/context-menu-context.js";
	import { menuCheckedStateMapping } from "./menu-attributes.js";
	import { MenuRadioGroupContext, MenuRadioItemContext, MenuRootContext } from "./menu-context.js";
	import { useMenuItemWiring } from "./menu-item-wiring.svelte.js";
	import type { MenuRadioGroupChangeEventDetails, MenuRadioItemProps } from "./menu-types.js";

	// 1. Props
	let {
		value,
		label,
		disabled = false,
		closeOnClick = false,
		nativeButton = false,
		id,
		ref = $bindable(null),
		...rest
	}: MenuRadioItemProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const menu = MenuRootContext.get("Menu.RadioItem");
	const store = new MenuRadioItemStore<WebTypes>(() => ({ value, disabled, closeOnClick }), {
		menu,
		contextMenu: ContextMenuRootContext.getOr(null),
		group: MenuRadioGroupContext.get("Menu.RadioItem"),
	});
	MenuRadioItemContext.set(store);

	// 3. Shared behaviours
	const item = useMenuItemWiring(
		menu,
		store.item,
		() => ({ label, nativeButton, element: ref, id }),
		{ uid },
	);

	// 4. Own wiring
	// A press selects the item's value.
	function onclick(event: MouseEvent): void {
		const details: MenuRadioGroupChangeEventDetails = createChangeEventDetails(
			REASONS.itemPress,
			event,
			undefined,
			{ preventUnmountOnClose() {} },
		);
		store.select(details);
	}
	const own = $derived(
		mergePropsN([item.props, { role: "menuitemradio", "aria-checked": store.checked, onclick }]),
	);
</script>

{#if item.visible}
	<Part
		tag="div"
		bind:ref
		state={store.state}
		attrs={menuCheckedStateMapping}
		{...own}
		user={rest}
		after={item.after}
	/>
{/if}
