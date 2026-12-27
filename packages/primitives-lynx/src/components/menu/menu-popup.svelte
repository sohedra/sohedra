<!--
  @component
  A container for the menu items. Renders a `<view>` element.
-->
<script lang="ts">
	import { isPhone, Part } from "../../foundation/kernel/index.js";
	import { popupTransitionStateMapping, usePopupElement } from "../../foundation/popup/index.js";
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

	// 4. Own wiring
	// A phone sends the page no key.
	const keys = isPhone() ? {} : { onkeydown: menuKeyDown(menu) };
</script>

<!-- No higher than the room for it, which a Menu.List in it gives way to. Visible overflow, so the
     arrow shows past the popup's edge. -->
<Part
	bind:ref
	state={menu.popupState(positioner)}
	attrs={popupTransitionStateMapping}
	style="display: flex; flex-direction: column; max-height: var(--available-height); overflow: visible"
	{...element.props}
	{...keys}
	user={rest}
/>
