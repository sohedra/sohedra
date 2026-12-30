<!--
  @component
  A container for the list. Renders a `<box>` element.
-->
<script lang="ts">
	import { comboboxInitialFocus } from "@sohedra/primitives-core/combobox";

	import { Part, usePlatform } from "../../foundation/kernel/index.js";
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
	const { focus, tree } = usePlatform();
	/** An outside input gets the focus back from a control in the popup, which goes with it. */
	function returnToInput() {
		const isInPopup = tree.contains(combobox.popup.popupElement, focus.record.element);
		return isInPopup ? combobox.elements.input : false;
	}
	// An outside input keeps focus while the popup is open; one inside it takes focus.
	const element = usePopupElement(combobox.popup, () => ({
		initialFocus: comboboxInitialFocus(initialFocus, inside),
		finalFocus: finalFocus ?? (inside || returnToInput),
		explicitFinalFocus: finalFocus == null ? false : undefined,
	}));
</script>

<!-- Focus on the popup itself goes on to the input, in it or beside it, which has the keys. -->
<Part
	bind:ref
	state={combobox.popupState(positioner)}
	focusable
	flexShrink={1}
	onFocus={() => combobox.elements.input?.focus()}
	{@attach element.attach}
	user={rest}
/>
