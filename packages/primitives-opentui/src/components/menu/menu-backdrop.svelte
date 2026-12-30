<!--
  @component
  An overlay displayed beneath the menu. Renders a `<box>` element.
-->
<script lang="ts">
	import { PopupBackdrop } from "../../foundation/popup/index.js";
	import { MenuRootContext } from "./menu-context.js";
	import { useMenuBackdropPress } from "./menu-press.js";
	import type { MenuBackdropProps } from "./menu-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: MenuBackdropProps = $props();

	// 2. Store and context
	const menu = MenuRootContext.get("Menu.Backdrop");

	// 4. Own wiring
	const own = { onMouseDown: useMenuBackdropPress(menu) };
</script>

<PopupBackdrop
	bind:ref
	{own}
	state={menu.backdropState}
	mounted={menu.popup.mounted && !menu.backdropPassesPointer}
	user={rest}
/>
