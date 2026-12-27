<!--
  @component
  A container for the list. Renders a `<box>` element.
-->
<script lang="ts">
	import { comboboxFinalFocus, comboboxInitialFocus } from "@sohedra/primitives-core/combobox";

	import { Part } from "../../foundation/kernel/index.js";
	import { usePopupElement } from "../../foundation/popup/index.js";
	import { ComboboxPositionerContext, ComboboxRootContext } from "./combobox-context.js";
	import type { ComboboxPopupProps } from "./combobox-types.js";

	// 1. Props
	let { initialFocus, finalFocus, ref = $bindable(null), ...rest }: ComboboxPopupProps = $props();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Combobox.Popup");
	const positioner = ComboboxPositionerContext.get("Combobox.Popup");

	const inside = $derived(combobox.inputInsidePopup);

	// 3. Shared behaviours
	// An outside input keeps focus while the popup is open; one inside it takes focus.
	const element = usePopupElement(combobox.popup, () => ({
		initialFocus: comboboxInitialFocus(initialFocus, inside),
		finalFocus: comboboxFinalFocus(finalFocus, inside),
	}));
</script>

<!-- Focus on the popup itself goes on to the input in it, which has the keys. -->
<Part
	bind:ref
	state={combobox.popupState(positioner)}
	focusable={inside}
	flexShrink={1}
	onFocus={() => combobox.elements.input?.focus()}
	{@attach element.attach}
	user={rest}
/>
