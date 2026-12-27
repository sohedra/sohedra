<!--
  @component
  A container for the select's items. Renders a `<view>` element.
-->
<script lang="ts">
	import { isPhone, Part } from "../../foundation/kernel/index.js";
	import { popupTransitionStateMapping, usePopupElement } from "../../foundation/popup/index.js";
	import { SelectPositionerContext, SelectRootContext } from "./select-context.js";
	import { selectKeyDown } from "./select-keys.js";
	import type { SelectPopupProps } from "./select-types.js";

	// 1. Props
	let { finalFocus, ref = $bindable(null), ...rest }: SelectPopupProps = $props();

	// 2. Store and context
	const select = SelectRootContext.get("Select.Popup");
	const positioner = SelectPositionerContext.get("Select.Popup");

	// 3. Shared behaviours
	const { filter } = select;
	// The selected item takes focus itself, if there is one. A filterable popup's input has it, but on a
	// phone, whose keyboard would open.
	const element = usePopupElement(select.popup, () => ({
		initialFocus: filter
			? isPhone()
				? undefined
				: filter.inputElement
			: select.selectedIndex === null
				? undefined
				: false,
		finalFocus,
	}));

	// 4. Own wiring
	// A phone sends the page no key.
	const keys = isPhone() || filter ? {} : { onkeydown: selectKeyDown(select) };
</script>

<!-- No higher than the room for it, which a Select.List in it gives way to. Visible overflow, so the
     arrow shows past the popup's edge. -->
<Part
	bind:ref
	state={select.popupState(positioner)}
	attrs={popupTransitionStateMapping}
	style="display: flex; flex-direction: column; max-height: var(--available-height); overflow: visible"
	{...element.props}
	{...keys}
	user={rest}
/>
