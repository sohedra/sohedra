<!--
  @component
  Groups all parts of a submenu. Doesn't render its own HTML element.
-->
<script lang="ts">
	import { MenuParentContext, MenuRootContext } from "./menu-context.js";
	import MenuRoot from "./menu-root.svelte";
	import type { MenuSubmenuRootProps } from "./menu-types.js";

	// 1. Props
	let { open = $bindable(), ...rootProps }: MenuSubmenuRootProps = $props();

	// 2. Store and context
	// The submenu's parent is the menu whose popup it sits in.
	const parent = MenuRootContext.get("Menu.SubmenuRoot");
	MenuParentContext.set({ type: "menu", store: parent });
</script>

<MenuRoot bind:open {...rootProps} />
