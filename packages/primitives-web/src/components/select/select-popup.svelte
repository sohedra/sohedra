<!--
  @component
  A container for the select list. Renders a `<div>` element.
-->
<script lang="ts">
	import type { UIEventHandler } from "svelte/elements";

	import { useTypeahead } from "../../foundation/collection/index.js";
	import { createCompositeKeyStop } from "../../foundation/composite/index.js";
	import { FOCUSABLE_POPUP_PROPS } from "../../foundation/focus/index.js";
	import {
		attachDisableScrollbarStyle,
		attachmentProps,
		CSPContext,
		DirectionContext,
		mergePropsN,
		mergeStyles,
		Part,
		type Props,
	} from "../../foundation/kernel/index.js";
	import { listboxProps, useListNavigationPopup } from "../../foundation/list/index.js";
	import { popupTransitionStateMapping, usePopupElement } from "../../foundation/popup/index.js";
	import { ToolbarRootContext } from "../toolbar/toolbar-context.js";
	import {
		SelectPopupContext,
		SelectPositionerContext,
		SelectRootContext,
	} from "./select-context.js";
	import { useSelectPopupAlignment } from "./select-popup-alignment.svelte.js";
	import type { SelectPopupProps } from "./select-types.js";

	// 1. Props
	let { finalFocus, ref = $bindable(null), ...rest }: SelectPopupProps = $props();

	// 2. Store and context
	const select = SelectRootContext.get("Select.Popup");
	const positioner = SelectPositionerContext.get("Select.Popup");
	const direction = DirectionContext.current();
	const csp = CSPContext.current();
	const insideToolbar = ToolbarRootContext.getOr(null) !== null;

	// 3. Shared behaviours
	const popup = usePopupElement(select.popup, () => ({ id: undefined, finalFocus }));
	// Item-aligned placement: the selected item's text over the trigger's value.
	const alignment = useSelectPopupAlignment(
		select,
		() => ({ rtl: direction.direction === "rtl" }),
		{ positioner },
	);
	// The popup's keys move the highlight; typing jumps to an item.
	const listNavigation = useListNavigationPopup(select);
	const typeahead = useTypeahead(select);
	SelectPopupContext.set(alignment);

	// 4. Own wiring
	// In a toolbar, the toolbar mustn't move focus with the popup's arrow, Home and End keys.
	const keyStop = insideToolbar ? createCompositeKeyStop() : {};

	const onscroll: UIEventHandler<HTMLElement> = (event) => {
		if (!select.listElement) {
			alignment.handleScroll(event.currentTarget);
		}
	};

	// The listbox, unless a rendered Select.List takes it; it scrolls itself while aligned.
	const listbox = $derived.by((): Props => {
		const aligned = select.alignItemWithTriggerActive;
		if (select.listElement !== null) {
			return { role: "presentation", style: aligned ? "height: 100%" : undefined };
		}
		return listboxProps({
			listId: select.listId,
			multiple: select.selection.multiple,
			readOnly: select.readOnly,
			scrolling: aligned,
			hidesScrollbar: select.popupHidesScrollbar,
		});
	});

	// The style that hides the popup's native scrollbar while it scrolls itself.
	const scrollbar = attachmentProps(attachDisableScrollbarStyle(csp));

	// The shared behaviours and the popup's own props handle the same events and keys
	// (`onkeydown`, `style`), so they are merged here, in this order.
	const own = $derived(
		mergePropsN([
			FOCUSABLE_POPUP_PROPS,
			typeahead.props,
			listNavigation.props,
			popup.props,
			listbox,
			keyStop,
			{ onscroll },
			scrollbar,
		]),
	);
</script>

<!-- The focus guards sit around the Popup's element, with no whitespace between them. -->
{#if popup.guarded}<span {...popup.guardBefore}></span>{/if}<Part
	tag="div"
	bind:ref
	state={select.popupState(positioner)}
	attrs={popupTransitionStateMapping}
	{...own}
	style={mergeStyles(own.style as string | undefined, popup.style)}
	user={rest}
/>{#if popup.guarded}<span {...popup.guardAfter}></span>{/if}
