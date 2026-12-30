<!--
  @component
  An overlay displayed beneath the combobox. Renders a `<view>` element.
-->
<script lang="ts">
	import { comboboxBackdropState } from "@sohedra/primitives-core/combobox";

	import { PopupBackdrop, popupTransitionStateMapping } from "../../foundation/popup/index.js";
	import { ComboboxRootContext } from "./combobox-context.js";
	import type { ComboboxBackdropProps } from "./combobox-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ComboboxBackdropProps = $props();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Combobox.Backdrop");
	const popup = combobox.popup;
</script>

<PopupBackdrop
	bind:ref
	state={comboboxBackdropState(combobox.popup.open, combobox.popup.transitionStatus)}
	attrs={popupTransitionStateMapping}
	mounted={popup.mounted}
	waiting={popup.positionerClaim.current?.position.isPositioned === false}
	user={rest}
/>
