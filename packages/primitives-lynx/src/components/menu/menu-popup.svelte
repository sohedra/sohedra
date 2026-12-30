<!--
  @component
  A container for the menu items. Renders a `<view>` element.
-->
<script lang="ts">
	import { warn } from "@sohedra/primitives-core/foundation/kernel";
	import type { LynxEvent, LynxKeyEvent } from "@sohedra/svelte-lynx";

	import { filterPopupKeyDown, filterPopupMouseMove } from "../../foundation/filter/index.js";
	import {
		isPhone,
		lynxPlatform,
		onMouseMove,
		Part,
		type Props,
		useFocusRecord,
	} from "../../foundation/kernel/index.js";
	import { catchTriggerTap } from "../../foundation/list/index.js";
	import { popupTransitionStateMapping, usePopupElement } from "../../foundation/popup/index.js";
	import { MenuPositionerContext, MenuRootContext } from "./menu-context.js";
	import { menuKeyDown } from "./menu-keys.js";
	import { topMenu } from "./menu-press.js";
	import type { MenuPopupProps } from "./menu-types.js";

	// 1. Props
	let { finalFocus, ref = $bindable(null), ...rest }: MenuPopupProps = $props();

	// 2. Store and context
	const menu = MenuRootContext.get("Menu.Popup");
	const positioner = MenuPositionerContext.get("Menu.Popup");
	const rules = $derived(menu.parentRules);
	const { filter } = menu;
	// A submenu of a filterable menu returns focus to that menu's input. On a phone its keyboard would open.
	const parentInput = $derived(isPhone() ? undefined : menu.returnFocusTarget);

	// 3. Shared behaviours
	// A key that opened the menu highlights an item, which takes focus itself. A menu with a trigger
	// returns focus as it closes, else its parent decides.
	const element = usePopupElement(menu.popup, () => ({
		// A phone's keyboard would open for the input: its screen reader goes into the popup, also into a
		// submenu's.
		initialFocus: isPhone() || (filter ? filter.inputElement : rules.takesFocus),
		finalFocus:
			finalFocus ??
			parentInput ??
			(menu.popup.activeTriggerElement !== null || rules.returnsFocus(menu.popup.openChangeReason)),
		// The input is the menu's own choice: focus that has moved on, as into another submenu, stays there.
		explicitFinalFocus: finalFocus == null && parentInput ? false : undefined,
	}));

	// 4. Own wiring
	// Says, in the console, that an open filterable menu has no input.
	$effect(() => {
		if (filter && menu.popup.open && filter.inputElement === null) {
			warn(
				"A filterable menu opened without a <Menu.Input>. Render the input inside <Menu.Popup>, or",
				"drop <Menu.FilterProvider> for a menu that does not filter.",
			);
		}
	});
	const record = useFocusRecord();
	function onfocus(event: LynxEvent) {
		record.props.onfocus(event);
		if (filter?.inputElement) {
			lynxPlatform.focus.focus(filter.inputElement);
		}
	}
	function onmove() {
		filter?.modality.pointer();
		filterPopupMouseMove(menu);
	}
	const onkeydown = (event: LynxKeyEvent) => filterPopupKeyDown(menu, event);
	// A phone sends the page no key, focuses no view and has no mouse.
	const own: Props = isPhone()
		? {}
		: {
				focusable: true,
				onfocus,
				onblur: record.props.onblur,
				onkeydown: filter ? onkeydown : menuKeyDown(menu),
				...(filter ? onMouseMove(onmove) : {}),
			};
</script>

<!-- No higher than the room for it, which a Menu.List in it gives way to. Visible overflow, so the
     arrow shows past the popup's edge. A press leaves the focus where it is: on a desktop for the keys to
     go on, and on a phone a filterable one's keyboard open. -->
<Part
	bind:ref
	ignore-focus={filter || !isPhone() ? true : undefined}
	state={menu.popupState(positioner)}
	attrs={popupTransitionStateMapping}
	style="display: flex; flex-direction: column; max-height: var(--available-height); overflow: visible"
	{...element.props}
	{...own}
	{...catchTriggerTap(topMenu(menu).popup)}
	user={rest}
/>
