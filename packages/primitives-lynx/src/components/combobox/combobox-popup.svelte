<!--
  @component
  A container for the list. Renders a `<view>` element.
-->
<script lang="ts">
	import { comboboxFinalFocus, comboboxInitialFocus } from "@sohedra/primitives-core/combobox";

	import { Part } from "../../foundation/kernel/index.js";
	import { popupTransitionStateMapping, usePopupElement } from "../../foundation/popup/index.js";
	import { ComboboxPositionerContext, ComboboxRootContext } from "./combobox-context.js";
	import type { ComboboxPopupProps } from "./combobox-types.js";

	// 1. Props
	let { initialFocus, finalFocus, ref = $bindable(null), ...rest }: ComboboxPopupProps = $props();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Combobox.Popup");
	const positioner = ComboboxPositionerContext.get("Combobox.Popup");

	const inside = $derived(combobox.inputInsidePopup);

	// 3. Shared behaviours
	// An outside input keeps focus while the popup is open; one inside it takes focus, unless a
	// touch opened it.
	const element = usePopupElement(combobox.popup, () => ({
		initialFocus: comboboxInitialFocus(initialFocus, inside),
		finalFocus: comboboxFinalFocus(finalFocus, inside),
	}));
</script>

<!-- No higher than the room for it, which a Combobox.List in it gives way to. Visible overflow, so the
     arrow shows past the popup's edge. -->
<Part
	bind:ref
	state={combobox.popupState(positioner)}
	attrs={popupTransitionStateMapping}
	style="display: flex; flex-direction: column; max-height: var(--available-height); overflow: visible"
	{...element.props}
	user={rest}
/>
