<!--
  @component
  A container for the select's items. Renders a `<box>` element.
-->
<script lang="ts">
	import { warn } from "@sohedra/primitives-core/foundation/kernel";

	import { Part, usePlatform } from "../../foundation/kernel/index.js";
	import { usePopupElement } from "../../foundation/popup/index.js";
	import { SelectPositionerContext, SelectRootContext } from "./select-context.js";
	import { filterPopupMouseMove } from "./select-filter.js";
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

	// 4. Own wiring
	const platform = usePlatform();
	function onMouseMove() {
		select.listNavigation.popupPointerMove();
		if (filter) filterPopupMouseMove(select, platform);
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
	onKeyDown={filter ? undefined : selectKeyDown(select)}
	onFocus={() => filter?.inputElement?.focus()}
	{onMouseMove}
	{@attach element.attach}
	user={rest}
/>
