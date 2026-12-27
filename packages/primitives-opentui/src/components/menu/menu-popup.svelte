<!--
  @component
  A container for the menu items. Renders a `<box>` element.
-->
<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { usePopupElement } from "../../foundation/popup/index.js";
	import { MenuPositionerContext, MenuRootContext } from "./menu-context.js";
	import { menuKeyDown } from "./menu-item-wiring.js";
	import type { MenuPopupProps } from "./menu-types.js";

	// 1. Props
	let { finalFocus, ref = $bindable(null), ...rest }: MenuPopupProps = $props();

	// 2. Store and context
	const menu = MenuRootContext.get("Menu.Popup");
	const positioner = MenuPositionerContext.get("Menu.Popup");
	const rules = $derived(menu.parentRules);

	// 3. Shared behaviours
	// A key that opened the menu highlights an item, which takes focus itself. A menu with a trigger
	// returns focus as it closes, else its parent decides.
	const element = usePopupElement(menu.popup, () => ({
		initialFocus: rules.takesFocus,
		finalFocus:
			finalFocus ??
			(menu.popup.activeTriggerElement !== null || rules.returnsFocus(menu.popup.openChangeReason)),
	}));
</script>

<!-- No higher than the room for it: OpenTUI shrinks no box that has a width. -->
<Part
	bind:ref
	state={menu.popupState(positioner)}
	focusable
	flexShrink={1}
	onKeyDown={menuKeyDown(menu)}
	onMouseMove={() => {
		menu.listNavigation.popupPointerMove();
		menu.pointerMoved(true);
	}}
	onMouseDown={menu.popupClicked}
	{@attach element.attach}
	user={rest}
/>
