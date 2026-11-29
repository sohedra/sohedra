<!--
  @component
  A container for the select list. Renders a `<div>` element.
-->
<script module lang="ts">
	// The popup scrolls itself while its selected item is aligned with the trigger.
	const SCROLLING_STYLE =
		"position: relative; max-height: 100%; overflow-x: hidden; overflow-y: auto";
</script>

<script lang="ts">
	import { ROVING_KEYS } from "@sohedra/primitives-core/foundation/composite";
	import type { KeyboardEventHandler, UIEventHandler } from "svelte/elements";

	import { useTypeahead } from "../../foundation/collection/index.js";
	import { FOCUSABLE_POPUP_PROPS } from "../../foundation/focus/index.js";
	import {
		attachmentProps,
		CspContext,
		DEFAULT_CSP,
		DirectionContext,
		LTR,
		mergePropsN,
		mergeStyles,
		Part,
		type Props,
	} from "../../foundation/kernel/index.js";
	import {
		attachDisableScrollbarStyle,
		DISABLE_SCROLLBAR_CLASS_NAME,
		useListNavigationPopup,
	} from "../../foundation/list/index.js";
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
	const direction = DirectionContext.getOr(LTR);
	const csp = CspContext.getOr(DEFAULT_CSP);
	const insideToolbar = ToolbarRootContext.getOr(null) !== null;

	// 3. Shared behaviours
	const popup = usePopupElement(select, () => ({ id: undefined, finalFocus }));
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
	const onkeydown: KeyboardEventHandler<HTMLElement> = (event) => {
		if (insideToolbar && ROVING_KEYS.indexOf(event.key) !== -1) {
			event.stopPropagation();
		}
	};

	const onscroll: UIEventHandler<HTMLElement> = (event) => {
		if (!select.listElement) {
			alignment.handleScroll(event.currentTarget);
		}
	};

	// The listbox role, unless a rendered Select.List takes it; the scrolling style while aligned.
	const listbox = $derived.by((): Props => {
		const aligned = select.alignItemWithTriggerActive;
		if (select.listElement !== null) {
			return { role: "presentation", style: aligned ? "height: 100%" : undefined };
		}
		return {
			role: "listbox",
			"aria-multiselectable": select.selection.multiple || undefined,
			"aria-readonly": select.readOnly || undefined,
			id: select.listId,
			style: aligned ? SCROLLING_STYLE : undefined,
			class: aligned ? DISABLE_SCROLLBAR_CLASS_NAME : undefined,
		};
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
			{ onkeydown, onscroll },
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
