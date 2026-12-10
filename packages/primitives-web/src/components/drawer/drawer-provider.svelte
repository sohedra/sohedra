<!--
	@component
	Provides a shared context for coordinating global Drawer UI, such as indent/background effects
	based on whether any Drawer is open. Doesn't render its own HTML element.
-->
<script lang="ts">
	import { DrawerProviderStore } from "@sohedra/primitives-core/drawer";

	import { DrawerProviderContext } from "./drawer-context.js";
	import type { DrawerProviderProps } from "./drawer-types.js";

	// 1. Props
	let { children }: DrawerProviderProps = $props();

	// 2. Store and context
	DrawerProviderContext.set(new DrawerProviderStore());
</script>

{@render children?.()}
