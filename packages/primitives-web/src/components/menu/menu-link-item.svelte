<!--
  @component
  A link in the menu that can be used to navigate to a different page or section. Renders an `<a>`
  element.
-->
<script lang="ts">
	import { MenuItemStore } from "@sohedra/primitives-core/menu";

	import { Part, type WebTypes } from "../../foundation/kernel/index.js";
	import { ContextMenuRootContext } from "../context-menu/context-menu-context.js";
	import { MenuRootContext } from "./menu-context.js";
	import { useMenuItemWiring } from "./menu-item-wiring.svelte.js";
	import type { MenuLinkItemProps } from "./menu-types.js";

	// 1. Props
	let {
		label,
		closeOnClick = false,
		id,
		ref = $bindable(null),
		...rest
	}: MenuLinkItemProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const menu = MenuRootContext.get("Menu.LinkItem");
	const store = new MenuItemStore<WebTypes>(() => ({ disabled: false, closeOnClick }), {
		menu,
		contextMenu: ContextMenuRootContext.getOr(null),
		kind: "link",
	});

	// 3. Shared behaviours
	const item = useMenuItemWiring(
		menu,
		store,
		() => ({ label, nativeButton: false, element: ref, id }),
		{ uid, link: true },
	);
</script>

{#if item.visible}
	<Part tag="a" bind:ref state={store.linkState} {...item.props} user={rest} after={item.after} />
{/if}
