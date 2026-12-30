<!--
  @component
  A component that creates a context menu activated by a long press, or by a desktop's right click.
  Doesn't render its own element.
-->
<script lang="ts">
	import { ContextMenuStore } from "@sohedra/primitives-core/context-menu";

	import type { LynxTypes } from "../../foundation/kernel/index.js";
	import { MenuParentContext } from "../menu/menu-context.js";
	import MenuRoot from "../menu/menu-root.svelte";
	import type { MenuRootActions } from "../menu/menu-types.js";
	import { ContextMenuRootContext } from "./context-menu-context.js";
	import type { ContextMenuRootProps } from "./context-menu-types.js";

	// 1. Props
	let { open = $bindable(), children, ...rootProps }: ContextMenuRootProps = $props();

	// 2. Store and context
	const contextMenu = new ContextMenuStore<LynxTypes>();
	ContextMenuRootContext.set(contextMenu);
	// The Menu.Root below is this context menu's own menu, opened at the finger or the mouse.
	MenuParentContext.set({ type: "context-menu", contextMenu });

	// 4. Own wiring
	let menu: MenuRootActions | undefined = $state();

	/** Closes the menu. */
	export function close(): void {
		menu?.close();
	}

	/**
	 * Ends the closing phase after an externally controlled closing animation finishes. Call
	 * `preventUnmountOnClose()` in `onOpenChange` first.
	 */
	export function unmount(): void {
		menu?.unmount();
	}
</script>

<MenuRoot bind:this={menu} bind:open {...rootProps}>
	{@render children?.()}
</MenuRoot>
