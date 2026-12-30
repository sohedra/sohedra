<!--
  @component
  An overlay displayed beneath the select. Renders a `<view>` element.
-->
<script lang="ts">
	import { PopupBackdrop, popupTransitionStateMapping } from "../../foundation/popup/index.js";
	import { SelectRootContext } from "./select-context.js";
	import type { SelectBackdropProps } from "./select-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: SelectBackdropProps = $props();

	// 2. Store and context
	const select = SelectRootContext.get("Select.Backdrop");
	const popup = select.popup;
</script>

<PopupBackdrop
	bind:ref
	state={select.backdropState}
	attrs={popupTransitionStateMapping}
	mounted={popup.mounted}
	waiting={popup.positionerClaim.current?.position.isPositioned === false}
	user={rest}
/>
