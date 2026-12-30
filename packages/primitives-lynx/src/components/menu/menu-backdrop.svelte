<!--
  @component
  An overlay displayed beneath the menu. Renders a `<view>` element.
-->
<script lang="ts">
	import { PopupBackdrop, popupTransitionStateMapping } from "../../foundation/popup/index.js";
	import { MenuRootContext } from "./menu-context.js";
	import type { MenuBackdropProps } from "./menu-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: MenuBackdropProps = $props();

	// 2. Store and context
	const menu = MenuRootContext.get("Menu.Backdrop");
	const popup = menu.popup;
</script>

<PopupBackdrop
	bind:ref
	state={menu.backdropState}
	attrs={popupTransitionStateMapping}
	mounted={popup.mounted}
	waiting={popup.positionerClaim.current?.position.isPositioned === false}
	user={rest}
/>
