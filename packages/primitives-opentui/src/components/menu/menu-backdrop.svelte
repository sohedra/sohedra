<!--
  @component
  An overlay displayed beneath the menu. Renders a `<box>` element.
-->
<script lang="ts">
	import { PopupBackdrop } from "../../foundation/popup/index.js";
	import { MenuRootContext } from "./menu-context.js";
	import type { MenuBackdropProps } from "./menu-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: MenuBackdropProps = $props();

	// 2. Store and context
	const menu = MenuRootContext.get("Menu.Backdrop");
</script>

<PopupBackdrop
	bind:ref
	state={menu.backdropState}
	mounted={menu.popup.mounted && !menu.backdropPassesPointer}
	user={rest}
/>
