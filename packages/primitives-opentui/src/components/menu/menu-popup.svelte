<!--
  @component
  A container for the menu items. Renders a `<box>` element.
-->
<script lang="ts">
	import type { KeyEvent, MouseEvent, Renderable } from "@opentui/core";
	import { type SohedraEvent, warn } from "@sohedra/primitives-core/foundation/kernel";
	import { useRenderer } from "@sohedra/svelte-opentui";
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

	import { isDragged, Part, tabStops, usePlatform } from "../../foundation/kernel/index.js";
	import { isTextFieldKey, useListPopupKeys } from "../../foundation/list/index.js";
	import { usePopupElement } from "../../foundation/popup/index.js";
	import { MenuPositionerContext, MenuRootContext } from "./menu-context.js";
	import { menuFilterInitialFocus, menuFilterPointerMove } from "./menu-filter-submenu.js";
	import { menuFilterPopupKeyDown } from "./menu-filter.js";
	import { menuPopupKeyDown } from "./menu-keys.js";
	import type { MenuPopupProps } from "./menu-types.js";

	// 1. Props
	let { finalFocus, ref = $bindable(null), ...rest }: MenuPopupProps = $props();

	// 2. Store and context
	const menu = MenuRootContext.get("Menu.Popup");
	const positioner = MenuPositionerContext.get("Menu.Popup");
	const rules = $derived(menu.parentRules);
	const { filter } = menu;
	// A submenu of a filterable menu returns focus to that menu's input, unless both close.
	const parentInput = $derived(
		menu.parent.type === "menu" && menu.parent.store.popup.open
			? menu.returnFocusTarget
			: undefined,
	);

	// 3. Shared behaviours
	// A key that opened the menu highlights an item, which takes focus itself. A menu with a trigger
	// returns focus as it closes, else its parent decides.
	const element = usePopupElement(menu.popup, () => ({
		initialFocus: filter ? menuFilterInitialFocus(menu, filter) : rules.takesFocus,
		finalFocus:
			finalFocus ??
			parentInput ??
			(menu.popup.activeTriggerElement !== null || rules.returnsFocus(menu.popup.openChangeReason)),
		// The input is the menu's own choice: focus that the app has moved on stays there.
		explicitFinalFocus: finalFocus == null && parentInput ? false : undefined,
	}));
	useListPopupKeys(() => (menu.popup.open ? menu.popup.popupElement : null));

	// 4. Own wiring
	const platform = usePlatform();
	const renderer = useRenderer();
	function isFirstControl(element: OpenTUIElement | null) {
		// Boundary: the popup is a box, or what a `render` snippet put in its place.
		const box = menu.popup.popupElement?.renderable as Renderable | undefined;
		return !!box && !!element && tabStops(box)[0] === element.renderable;
	}
	function onKeyDown(event: KeyEvent) {
		// An item's or a control's own handler may have prevented it.
		if ((event as SohedraEvent<KeyEvent>).sohedraHandlerPrevented) return;
		const focused = platform.focus.record.element;
		// A filterable menu's input has its own keys, and any other text field its text.
		if (focused === filter?.inputElement || isTextFieldKey(focused, event)) return;
		if (!filter) {
			menuPopupKeyDown(menu, event);
			return;
		}
		// Tab goes from control to control, both ways. Back from the first, it closes the menu as on the input.
		const goesOn = event.name === "tab" && !(event.shift && isFirstControl(focused));
		if (!goesOn) {
			menuFilterPopupKeyDown(menu, event);
		}
	}
	function onMouseMove() {
		menu.listNavigation.popupPointerMove();
		menu.pointerMoved(true);
		if (filter) {
			menuFilterPointerMove(menu, filter, platform);
		}
	}
	// All it hears of a press that began on the trigger and is dragged onto it.
	function onMouseOver(event: MouseEvent) {
		if (isDragged(renderer, event)) {
			onMouseMove();
		}
	}
	function onMouseDown() {
		// Whatever press opened the menu is over.
		menu.pressGesture.reset();
		menu.popupClicked();
	}
	// Warns of an open filterable menu without its input, which has the keyboard.
	$effect(() => {
		if (filter && menu.popup.open && filter.inputElement === null) {
			warn(
				"A filterable menu opened without a <Menu.Input>. Render the input inside " +
					"<Menu.Popup>, or drop <Menu.FilterProvider> for a menu that does not filter.",
			);
		}
	});
</script>

<!-- No higher than the room for it: OpenTUI shrinks no box that has a width. -->
<Part
	bind:ref
	state={menu.popupState(positioner)}
	focusable
	flexShrink={1}
	{onKeyDown}
	onFocus={() => filter?.inputElement?.focus()}
	{onMouseMove}
	{onMouseOver}
	{onMouseDown}
	{@attach element.attach}
	user={rest}
/>
