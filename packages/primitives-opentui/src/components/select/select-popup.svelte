<!--
  @component
  A container for the select's items. Renders a `<box>` element.
-->
<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { usePopupElement } from "../../foundation/popup/index.js";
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
	// The selected item takes focus itself, if there is one. A filterable popup's input has focus.
	const element = usePopupElement(select.popup, () => ({
		initialFocus: filter ? filter.inputElement : select.selectedIndex === null ? undefined : false,
		finalFocus,
	}));
</script>

<Part
	bind:ref
	state={select.popupState(positioner)}
	focusable
	flexShrink={1}
	onKeyDown={filter ? undefined : selectKeyDown(select)}
	onFocus={() => filter?.inputElement?.focus()}
	onMouseMove={select.listNavigation.popupPointerMove}
	{@attach element.attach}
	user={rest}
/>
