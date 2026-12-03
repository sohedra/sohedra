<!--
  @component
  An overlay displayed beneath the select popup. Renders a `<div>` element.
-->
<script lang="ts">
	import { PopupBackdrop, popupTransitionStateMapping } from "../../foundation/popup/index.js";
	import { SelectRootContext } from "./select-context.js";
	import type { SelectBackdropProps } from "./select-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: SelectBackdropProps = $props();

	// 2. Store and context
	const select = SelectRootContext.get("Select.Backdrop");
</script>

<PopupBackdrop
	bind:ref
	state={select.backdropState}
	attrs={popupTransitionStateMapping}
	mounted={select.popup.mounted}
	passPointer={false}
	user={rest}
/>
