<!--
  @component
  An overlay displayed beneath the select. Renders a `<box>` element.
-->
<script lang="ts">
	import type { MouseEvent } from "@opentui/core";

	import { PopupBackdrop } from "../../foundation/popup/index.js";
	import { SelectRootContext } from "./select-context.js";
	import type { SelectBackdropProps } from "./select-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: SelectBackdropProps = $props();

	// 2. Store and context
	const select = SelectRootContext.get("Select.Backdrop");

	// 4. Own wiring
	// A press on it closes the select alone: a popup around it doesn't take it as outside itself.
	const own = {
		onMouseDown: (event: MouseEvent) =>
			select.popup.dismiss.claimPress(event, select.popup.positionerElement),
	};
</script>

<PopupBackdrop
	bind:ref
	{own}
	state={select.backdropState}
	mounted={select.popup.mounted}
	user={rest}
/>
