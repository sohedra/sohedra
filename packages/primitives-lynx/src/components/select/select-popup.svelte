<!--
  @component
  A container for the select's items. Renders a `<view>` element.
-->
<script lang="ts">
	import { warn } from "@sohedra/primitives-core/foundation/kernel";

	import {
		isPhone,
		lynxPlatform,
		onMouseMove,
		Part,
		type Props,
	} from "../../foundation/kernel/index.js";
	import { catchTriggerTap } from "../../foundation/list/index.js";
	import { popupTransitionStateMapping, usePopupElement } from "../../foundation/popup/index.js";
	import { SelectPositionerContext, SelectRootContext } from "./select-context.js";
	import { closeOnEscape, selectKeyDown } from "./select-keys.js";
	import type { SelectPopupProps } from "./select-types.js";

	// 1. Props
	let { finalFocus, ref = $bindable(null), ...rest }: SelectPopupProps = $props();

	// 2. Store and context
	const select = SelectRootContext.get("Select.Popup");
	const positioner = SelectPositionerContext.get("Select.Popup");

	// 3. Shared behaviours
	const { filter } = select;
	// The selected item takes focus itself, if there is one. A filterable popup's input has it, but not on
	// a phone, whose keyboard would open: its screen reader goes to the selected item.
	const element = usePopupElement(select.popup, () => ({
		initialFocus: filter
			? isPhone()
				? (select.collection.elementAt(select.selectedIndex) ?? undefined)
				: filter.inputElement
			: select.selectedIndex === null
				? undefined
				: false,
		finalFocus,
	}));

	// 4. Own wiring
	const { focus, tree } = lynxPlatform;
	// Says, in the console, that an open filterable select has no input.
	$effect(() => {
		if (filter && select.popup.open && filter.inputElement === null) {
			warn(
				"A filterable select opened without a <Select.Input>. Render the input inside",
				"<Select.Popup>, or drop <Select.FilterProvider> for a select that does not filter.",
			);
		}
	});
	function focusInput() {
		if (filter?.inputElement) {
			focus.focus(filter.inputElement);
		}
	}
	/** The mouse leads from now on. The input gets the focus back, but not from a part or a popup in this one. */
	function onmove() {
		const { popup } = select;
		filter?.modality.pointer();
		const isInside = tree.contains(popup.popupElement, focus.record.element);
		const isInNested = (popup.tree?.children(popup.nodeId).length ?? 0) > 0;
		if (popup.open && !isInside && !isInNested) {
			focusInput();
		}
	}
	// A phone sends the page no key, focuses no view and has no mouse.
	const own: Props = isPhone()
		? {}
		: {
				focusable: true,
				onfocus: focusInput,
				onkeydown: filter ? closeOnEscape : selectKeyDown(select),
				...(filter && onMouseMove(onmove)),
			};
</script>

<!-- No higher than the room for it, which a Select.List in it gives way to. Visible overflow, so the
     arrow shows past the popup's edge. A press in a filterable one leaves the input its focus, and a
     phone its keyboard. -->
<Part
	bind:ref
	ignore-focus={filter ? true : undefined}
	state={select.popupState(positioner)}
	attrs={popupTransitionStateMapping}
	style="display: flex; flex-direction: column; max-height: var(--available-height); overflow: visible"
	{...element.props}
	{...own}
	{...catchTriggerTap(select.popup)}
	user={rest}
/>
