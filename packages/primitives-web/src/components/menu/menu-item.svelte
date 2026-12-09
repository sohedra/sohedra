<!--
  @component
  An individual interactive item in the menu. Renders a `<div>` element.
-->
<script lang="ts">
	import { MenuItemStore } from "@sohedra/primitives-core/menu";

	import { Part, type WebTypes } from "../../foundation/kernel/index.js";
	import { ContextMenuRootContext } from "../context-menu/context-menu-context.js";
	import { MenuRootContext } from "./menu-context.js";
	import { useMenuItemWiring } from "./menu-item-wiring.svelte.js";
	import type { MenuItemProps } from "./menu-types.js";

	// 1. Props
	let {
		label,
		disabled = false,
		closeOnClick = true,
		nativeButton = false,
		id,
		ref = $bindable(null),
		...rest
	}: MenuItemProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const menu = MenuRootContext.get("Menu.Item");
	// Inside a context menu, the release of the right click that opened it has its own rules.
	const store = new MenuItemStore<WebTypes>(() => ({ disabled, closeOnClick }), {
		menu,
		contextMenu: ContextMenuRootContext.getOr(null),
	});

	// 3. Shared behaviours
	const item = useMenuItemWiring(menu, store, () => ({ label, nativeButton, element: ref, id }), {
		uid,
	});
</script>

{#if item.visible}
	<Part tag="div" bind:ref state={store.state} {...item.props} user={rest} after={item.after} />
{/if}
