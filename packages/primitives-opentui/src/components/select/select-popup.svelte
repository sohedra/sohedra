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
	// The selected item takes focus itself, if there is one.
	const element = usePopupElement(select.popup, () => ({
		initialFocus: select.selectedIndex === null ? undefined : false,
		finalFocus,
	}));
</script>

<Part
	bind:ref
	state={select.popupState(positioner)}
	focusable
	flexShrink={1}
	onKeyDown={selectKeyDown(select)}
	onMouseMove={select.listNavigation.popupPointerMove}
	{@attach element.attach}
	user={rest}
/>
