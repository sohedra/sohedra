<!--
  @component
  A container for the list. Renders a `<div>` element.
-->
<script lang="ts">
	import {
		comboboxFinalFocus,
		comboboxInitialFocus,
		getComboboxPopupId,
	} from "@sohedra/primitives-core/combobox";
	import { mergeStyles } from "@sohedra/primitives-core/foundation/kernel";
	import { untrack } from "svelte";
	import type { FocusEventHandler } from "svelte/elements";

	import { FOCUSABLE_POPUP_PROPS } from "../../foundation/focus/index.js";
	import {
		contains,
		getTarget,
		isHTMLElement,
		mergePropsN,
		Part,
	} from "../../foundation/kernel/index.js";
	import { popupTransitionStateMapping, usePopupElement } from "../../foundation/popup/index.js";
	import { ComboboxPositionerContext, ComboboxRootContext } from "./combobox-context.js";
	import { useComboboxDismissButton } from "./combobox-dismiss-button.js";
	import type { ComboboxPopupProps } from "./combobox-types.js";

	// 1. Props
	let {
		id,
		initialFocus,
		finalFocus,
		ref = $bindable(null),
		...rest
	}: ComboboxPopupProps = $props();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Combobox.Popup");
	const positioner = ComboboxPositionerContext.get("Combobox.Popup");

	const inside = $derived(combobox.inputInsidePopup);

	// 3. Shared behaviours
	// An outside input keeps focus while the popup is open; one inside it takes focus, unless a
	// touch opened it. The hidden dismiss buttons count as inside the popup.
	const popup = usePopupElement(combobox.popup, () => ({
		id: id ?? (inside ? getComboboxPopupId(combobox.id) : undefined),
		initialFocus: comboboxInitialFocus(initialFocus, inside),
		finalFocus: comboboxFinalFocus(finalFocus, inside),
		explicitFinalFocus: finalFocus != null,
		insideElements: () => combobox.elements.dismissButtons,
	}));
	// The hidden button after the popup, while a focus trap holds it.
	const dismissButton = useComboboxDismissButton(combobox, "end");

	// 4. Own wiring
	// Focus landing on the list or the popup itself returns to the input.
	const onfocusin: FocusEventHandler<HTMLElement> = (event) => {
		untrack(() => {
			const target = getTarget(event) as Element | null;
			const input = combobox.elements.input;
			const onList = contains(combobox.elements.list as Element | null, target);
			if (
				combobox.popup.openMethod !== "touch" &&
				(onList || target === event.currentTarget) &&
				isHTMLElement(input)
			) {
				input.focus();
			}
		});
	};

	// The popup's focusability and dismissal, its role and its handler, in this order.
	const own = $derived(
		mergePropsN([
			FOCUSABLE_POPUP_PROPS,
			popup.props,
			{ id: id ?? (inside ? getComboboxPopupId(combobox.id) : undefined) },
			{ role: inside ? "dialog" : "presentation" },
			{ onfocusin },
		]),
	);
</script>

<!-- The focus guards sit around the Popup's element, with no whitespace between them. -->
{#if popup.guarded}<span {...popup.guardBefore}></span>{/if}<Part
	tag="div"
	bind:ref
	state={combobox.popupState(positioner)}
	attrs={popupTransitionStateMapping}
	{...own}
	style={mergeStyles(own.style as string | undefined, popup.style)}
	user={rest}
/>{#if dismissButton.rendered && combobox.popup.focusManagerModal}
	<span {...dismissButton.props}></span>
{/if}{#if popup.guarded}<span {...popup.guardAfter}></span>{/if}
