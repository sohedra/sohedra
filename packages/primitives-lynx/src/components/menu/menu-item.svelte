<!--
  @component
  An individual interactive item in the menu. Renders a `<view>` element.
-->
<script lang="ts">
	import { MenuItemStore } from "@sohedra/primitives-core/menu";

	import { Part, type LynxTypes } from "../../foundation/kernel/index.js";
	import { MenuRootContext } from "./menu-context.js";
	import { useMenuItemWiring } from "./menu-item-wiring.svelte.js";
	import type { MenuItemProps } from "./menu-types.js";

	// 1. Props
	let {
		label,
		disabled = false,
		closeOnClick = true,
		ref = $bindable(null),
		...rest
	}: MenuItemProps = $props();

	// 2. Store and context
	const menu = MenuRootContext.get("Menu.Item");
	const store = new MenuItemStore<LynxTypes>(() => ({ disabled, closeOnClick }), {
		menu,
		contextMenu: menu.contextMenu,
	});

	// 3. Shared behaviours
	const item = useMenuItemWiring(menu, store, () => ({ label }));
</script>

{#if item.isVisible}
	<Part
		bind:ref
		state={store.state}
		accessibility-label={label}
		{...item.props}
		user={rest}
		after={item.after}
	/>
{/if}
