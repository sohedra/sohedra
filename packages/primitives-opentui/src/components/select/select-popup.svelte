<!--
  @component
  A container for the select's items. Renders a `<box>` element.
-->
<script lang="ts">
	import type { KeyEvent } from "@opentui/core";
	import { warn } from "@sohedra/primitives-core/foundation/kernel";
	import { on } from "svelte/events";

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
	const element = usePopupElement(select.popup, () => ({
		initialFocus: filter?.inputElement,
		finalFocus,
	}));

	// 4. Own wiring
	const platform = usePlatform();
	const keyDown = selectKeyDown(select);
	// OpenTUI gives a key to the focused element alone. One that a control in the popup leaves, such as an
	// arrow on a button above the items, is the popup's; a filterable select's input has its own keys.
	$effect(() => {
		const { element: focused } = platform.focus.record;
		if (!focused || focused === filter?.inputElement) return;
		if (!platform.tree.contains(select.popup.popupElement, focused)) return;
		const handler = (event: KeyEvent) => {
			if (!event.defaultPrevented) keyDown(event);
		};
		// Boundary: Svelte's `on` names the DOM's types; the binding's elements take OpenTUI's events.
		return on(focused as never, "KeyDown", handler as never);
	});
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
	onKeyDown={filter ? undefined : keyDown}
	onFocus={() => filter?.inputElement?.focus()}
	{onMouseMove}
	{@attach element.attach}
	user={rest}
/>
