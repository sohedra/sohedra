<!--
  @component
  A container for the menu items. Renders a `<div>` element.
-->
<script lang="ts">
	import { partId } from "@sohedra/primitives-core/foundation/kernel";

	import { useTypeahead } from "../../foundation/collection/index.js";
	import { createCompositeKeyStop } from "../../foundation/composite/index.js";
	import { useRenderedLabel } from "../../foundation/filter/index.js";
	import { FOCUSABLE_POPUP_PROPS, ROOT_OWNER_ATTRIBUTE } from "../../foundation/focus/index.js";
	import { mergePropsN, Part, type Props } from "../../foundation/kernel/index.js";
	import { useListNavigationPopup } from "../../foundation/list/index.js";
	import { popupTransitionStateMapping, usePopupElement } from "../../foundation/popup/index.js";
	import { ToolbarRootContext } from "../toolbar/toolbar-context.js";
	import {
		MenuFilterSubmenuContext,
		MenuPositionerContext,
		MenuRootContext,
	} from "./menu-context.js";
	import { useMenuFilterSubmenuHandoff } from "./menu-filter-submenu.svelte.js";
	import { menuFilterInitialFocus, useMenuFilterPopup } from "./menu-filter.svelte.js";
	import type { MenuPopupProps } from "./menu-types.js";

	// 1. Props
	let { id, finalFocus, ref = $bindable(null), ...rest }: MenuPopupProps = $props();

	// 2. Store and context
	const menu = MenuRootContext.get("Menu.Popup");
	const positioner = MenuPositionerContext.get("Menu.Popup");
	const insideToolbar = ToolbarRootContext.getOr(null) !== null;
	const rules = $derived(menu.parentRules);
	// A filterable menu's popup is a dialog holding the input and the list.
	const filter = menu.filter;
	const filterSubmenu = MenuFilterSubmenuContext.getOr(null);

	// 3. Shared behaviours
	// A plain menu's Menu.List takes the `menu` role and, on a pointer opening, focus; a keyboard
	// opening highlights an item, which takes focus itself.
	const initialFocus = $derived(
		rules.takesFocus && menu.listElement !== null
			? () => (menu.activeIndex === null ? (menu.listElement as HTMLElement | null) : false)
			: rules.takesFocus,
	);
	const role = $derived(filter ? "dialog" : menu.listElement !== null ? "presentation" : "menu");
	const renderedLabel = useRenderedLabel();
	// A plain submenu of a filterable parent hands focus back to the parent's input.
	const parentHandoff = useMenuFilterSubmenuHandoff(menu);
	// Where a submenu under a filter returns focus: the element that held it in the parent.
	const returnElement = filterSubmenu?.returnElement ?? parentHandoff?.returnElement;
	// A submenu takes focus through its list's first highlight. A menu with an active trigger
	// returns focus on close, else its parent decides.
	const popup = usePopupElement(menu.popup, () => ({
		id: id ?? undefined,
		initialFocus: filter ? menuFilterInitialFocus(menu, filter) : initialFocus,
		finalFocus:
			finalFocus ??
			returnElement ??
			(menu.popup.activeTriggerElement != null || rules.returnsFocus(menu.popup.openChangeReason)),
		// The return element is the popup's own default: focus that moved on stays.
		explicitFinalFocus: finalFocus !== undefined || returnElement === undefined,
	}));
	const listNavigation = useListNavigationPopup(menu);
	const typeahead = useTypeahead(menu);
	const filterPopup = filter && useMenuFilterPopup(menu, filter);

	// 4. Own wiring
	// The pointer moving over the popup lets a submenu's hover go; a click keeps a hover-opened
	// menu open. A menubar's menu hands the keys it left to the menubar.
	const popupHandlers: Props = {
		onmousemove: () => menu.pointerMoved(true),
		onclick: () => menu.popupClicked(),
		onkeydown(event: KeyboardEvent & { currentTarget: HTMLElement }) {
			// A menubar's menus, submenus included, hand it the keys they leave.
			const relay = menu.keyRelay;
			if (relay && !event.cancelBubble) {
				relay(event);
			}
		},
	};
	// In a toolbar, the popup's arrow, Home and End keys stay in the popup.
	const keyStop = insideToolbar ? createCompositeKeyStop() : {};
	// Labelled by the active trigger's rendered id unless the user labels it, or the list.
	const labelledBy = $derived.by(() => {
		if (role === "presentation") {
			return undefined;
		}
		if (rest["aria-labelledby"] != null || rest["aria-label"] || renderedLabel.labelled) {
			return rest["aria-labelledby"] ?? undefined;
		}
		const trigger = menu.popup.activeTriggerElement as HTMLElement | null;
		return trigger ? trigger.id || undefined : (menu.popup.activeTriggerId ?? undefined);
	});
	// The popup's own handlers, then the shared behaviours', merged here in this order; `Part`
	// merges the user's props over them.
	const own = $derived(
		mergePropsN([
			keyStop,
			popupHandlers,
			typeahead.props,
			listNavigation.props,
			popup.props,
			filterPopup?.props,
			parentHandoff?.props,
			renderedLabel.props,
			// A filterable submenu's close key, before the list's own keys.
			filterSubmenu ? { onkeydown: filterSubmenu.popupKeyDown } : undefined,
		]),
	);
</script>

<!-- The focus guards sit around the Popup's element, with no whitespace between them. -->
{#if popup.guarded}<span {...popup.guardBefore}></span>{/if}<Part
	tag="div"
	bind:ref
	state={menu.popupState(positioner)}
	attrs={popupTransitionStateMapping}
	{...own}
	id={partId(id, menu.popup.defaultPopupId)}
	{role}
	{...FOCUSABLE_POPUP_PROPS}
	aria-orientation={role === "menu" && menu.orientation === "horizontal" ? "horizontal" : undefined}
	aria-labelledby={labelledBy}
	style={popup.style}
	user={rest}
	after={{ [ROOT_OWNER_ATTRIBUTE]: menu.rootId }}
/>{#if popup.guarded}<span {...popup.guardAfter}></span>{/if}
