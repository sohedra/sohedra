<!--
  @component
  An overlay displayed beneath the menu. Renders a `<box>` element.
-->
<script lang="ts">
	import type { MouseEvent } from "@opentui/core";

	import { PopupBackdrop } from "../../foundation/popup/index.js";
	import { MenuRootContext } from "./menu-context.js";
	import type { MenuBackdropProps } from "./menu-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: MenuBackdropProps = $props();

	// 2. Store and context
	const menu = MenuRootContext.get("Menu.Backdrop");

	// 4. Own wiring
	// A press on it closes the menu alone: a popup around it doesn't take it as outside itself.
	const own = {
		onMouseDown: (event: MouseEvent) =>
			menu.popup.dismiss.claimPress(event, menu.popup.positionerElement),
	};
</script>

<PopupBackdrop
	bind:ref
	{own}
	state={menu.backdropState}
	mounted={menu.popup.mounted && !menu.backdropPassesPointer}
	user={rest}
/>
