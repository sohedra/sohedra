<!--
  @component
  An overlay displayed beneath the combobox. Renders a `<box>` element.
-->
<script lang="ts">
	import type { MouseEvent } from "@opentui/core";
	import { comboboxBackdropState } from "@sohedra/primitives-core/combobox";

	import { PopupBackdrop } from "../../foundation/popup/index.js";
	import { ComboboxRootContext } from "./combobox-context.js";
	import type { ComboboxBackdropProps } from "./combobox-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ComboboxBackdropProps = $props();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Combobox.Backdrop");

	// 4. Own wiring
	// A press on it closes the combobox alone: a popup around it doesn't take it as outside itself.
	const own = {
		onMouseDown: (event: MouseEvent) =>
			combobox.popup.dismiss.claimPress(event, combobox.popup.positionerElement),
	};
</script>

<PopupBackdrop
	bind:ref
	{own}
	state={comboboxBackdropState(combobox.popup.open, combobox.popup.transitionStatus)}
	mounted={combobox.popup.mounted}
	user={rest}
/>
