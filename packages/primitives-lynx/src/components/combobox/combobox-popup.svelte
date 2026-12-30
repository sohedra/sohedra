<!--
  @component
  A container for the list. Renders a `<view>` element.
-->
<script lang="ts">
	import { comboboxInitialFocus } from "@sohedra/primitives-core/combobox";
	import type { LynxEvent } from "@sohedra/svelte-lynx";

	import {
		isPhone,
		lynxPlatform,
		Part,
		type Props,
		useFocusRecord,
	} from "../../foundation/kernel/index.js";
	import { catchTriggerTap } from "../../foundation/list/index.js";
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
	const { focus, tree } = lynxPlatform;
	/** An outside input gets a desktop's focus back from a control in the popup, which goes with it. */
	function returnToInput() {
		const isInPopup = tree.contains(combobox.popup.popupElement, focus.record.element);
		return !isPhone() && isInPopup ? combobox.elements.input : false;
	}
	// An outside input keeps focus while the popup is open; one inside it takes focus, unless a
	// touch opened it.
	const element = usePopupElement(combobox.popup, () => ({
		initialFocus: comboboxInitialFocus(initialFocus, inside),
		finalFocus: finalFocus ?? (inside || returnToInput),
		explicitFinalFocus: finalFocus == null ? false : undefined,
	}));

	// 4. Own wiring
	const record = useFocusRecord();
	/** Focus on the popup itself goes on to the input, which has the keys. */
	function onfocus(event: LynxEvent) {
		record.props.onfocus(event);
		if (combobox.elements.input) {
			focus.focus(combobox.elements.input);
		}
	}
	// A phone focuses no view.
	const own: Props = isPhone() ? {} : { focusable: true, onfocus, onblur: record.props.onblur };
</script>

<!-- No higher than the room for it, which a Combobox.List in it gives way to. Visible overflow, so the
     arrow shows past the popup's edge. A press leaves the input its focus, and a phone's keyboard open. -->
<Part
	bind:ref
	ignore-focus
	state={combobox.popupState(positioner)}
	attrs={popupTransitionStateMapping}
	style="display: flex; flex-direction: column; max-height: var(--available-height); overflow: visible"
	{...element.props}
	{...own}
	{...catchTriggerTap(combobox.popup)}
	user={rest}
/>
