<!--
  @component
  A menu item that toggles a setting on or off. Renders a `<div>` element.
-->
<script lang="ts">
	import { bound, REASONS } from "@sohedra/primitives-core/foundation/kernel";
	import { MenuCheckboxItemStore } from "@sohedra/primitives-core/menu";

	import {
		createChangeEventDetails,
		mergePropsN,
		Part,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import { ContextMenuRootContext } from "../context-menu/context-menu-context.js";
	import { menuCheckedStateMapping } from "./menu-attributes.js";
	import { MenuCheckboxItemContext, MenuRootContext } from "./menu-context.js";
	import { useMenuItemWiring } from "./menu-item-wiring.svelte.js";
	import type { MenuCheckboxItemChangeEventDetails, MenuCheckboxItemProps } from "./menu-types.js";

	// 1. Props
	let {
		label,
		checked = $bindable(),
		defaultChecked,
		onCheckedChange,
		disabled = false,
		closeOnClick = false,
		nativeButton = false,
		id,
		ref = $bindable(null),
		...rest
	}: MenuCheckboxItemProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const menu = MenuRootContext.get("Menu.CheckboxItem");
	const store = new MenuCheckboxItemStore<WebTypes>(
		() => ({ disabled, closeOnClick, defaultChecked, onCheckedChange }),
		{
			checked: bound(
				() => checked,
				(next) => (checked = next),
			),
			menu,
			contextMenu: ContextMenuRootContext.getOr(null),
		},
	);
	MenuCheckboxItemContext.set(store);

	// 3. Shared behaviours
	const item = useMenuItemWiring(
		menu,
		store.item,
		() => ({ label, nativeButton, element: ref, id }),
		{ uid },
	);

	// 4. Own wiring
	// A press toggles the item.
	function onclick(event: MouseEvent): void {
		const details: MenuCheckboxItemChangeEventDetails = createChangeEventDetails(
			REASONS.itemPress,
			event,
			undefined,
			{ preventUnmountOnClose() {} },
		);
		store.toggle(details);
	}
	const own = $derived(
		mergePropsN([item.props, { role: "menuitemcheckbox", "aria-checked": store.checked, onclick }]),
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
