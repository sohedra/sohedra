<!--
  @component
  An overlay displayed beneath the combobox. Renders a `<box>` element.
-->
<script lang="ts">
	import { comboboxBackdropState } from "@sohedra/primitives-core/combobox";

	import { PopupBackdrop } from "../../foundation/popup/index.js";
	import { ComboboxRootContext } from "./combobox-context.js";
	import type { ComboboxBackdropProps } from "./combobox-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ComboboxBackdropProps = $props();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Combobox.Backdrop");
</script>

<PopupBackdrop
	bind:ref
	state={comboboxBackdropState(combobox.popup.open, combobox.popup.transitionStatus)}
	mounted={combobox.popup.mounted}
	user={rest}
/>
