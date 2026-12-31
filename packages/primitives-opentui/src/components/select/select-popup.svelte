<!--
  @component
  A container for the select's items. Renders a `<box>` element.
-->
<script lang="ts">
	import type { KeyEvent } from "@opentui/core";
	import { warn } from "@sohedra/primitives-core/foundation/kernel";

	import { Part, usePlatform } from "../../foundation/kernel/index.js";
	import { isTextFieldKey, useListPopupKeys } from "../../foundation/list/index.js";
	import { usePopupElement } from "../../foundation/popup/index.js";
	import { SelectPositionerContext, SelectRootContext } from "./select-context.js";
	import { filterPopupMouseMove } from "./select-filter.js";
	import { selectPopupKeyDown } from "./select-keys.js";
	import type { SelectPopupProps } from "./select-types.js";

	// 1. Props
	let { finalFocus, ref = $bindable(null), ...rest }: SelectPopupProps = $props();

	// 2. Store and context
	const select = SelectRootContext.get("Select.Popup");
	const positioner = SelectPositionerContext.get("Select.Popup");

	// 3. Shared behaviours
	const { filter } = select;
	const element = usePopupElement(select.popup, () => ({
		initialFocus: filter?.inputElement,
		finalFocus,
	}));
	useListPopupKeys(() => (select.popup.open ? select.popup.popupElement : null));

	// 4. Own wiring
	const platform = usePlatform();
	function onKeyDown(event: KeyEvent) {
		const focused = platform.focus.record.element;
		// A filterable select's input has its own keys, and any other text field its text.
		if (filter && focused === filter.inputElement) return;
		if (!isTextFieldKey(focused, event)) {
			selectPopupKeyDown(select, event);
		}
	}
	function onMouseMove() {
		select.listNavigation.popupPointerMove();
		if (filter) {
			filterPopupMouseMove(select, platform);
		}
	}
	// Warns of an open filterable select without its input, which has the keyboard.
	$effect(() => {
		if (filter && select.popup.open && filter.inputElement === null) {
			warn(
				"A filterable select opened without a <Select.Input>. Render the input inside " +
					"<Select.Popup>, or drop <Select.FilterProvider> for a select that does not filter.",
			);
		}
	});
</script>

<Part
	bind:ref
	state={select.popupState(positioner)}
	focusable
	flexShrink={1}
	{onKeyDown}
	onFocus={() => filter?.inputElement?.focus()}
	{onMouseMove}
	{@attach element.attach}
	user={rest}
/>
