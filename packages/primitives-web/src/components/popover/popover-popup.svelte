<!--
  @component
  A container for the popover contents. Renders a `<div>` element.
-->
<script lang="ts">
	import { ROVING_KEYS } from "@sohedra/primitives-core/foundation/composite";
	import { partId } from "@sohedra/primitives-core/foundation/kernel";
	import type { KeyboardEventHandler } from "svelte/elements";

	import { FOCUSABLE_POPUP_PROPS } from "../../foundation/focus/index.js";
	import { mergePropsN, Part } from "../../foundation/kernel/index.js";
	import { popupTransitionStateMapping, usePopupElement } from "../../foundation/popup/index.js";
	import { ToolbarRootContext } from "../toolbar/toolbar-context.js";
	import {
		PopoverPopupContext,
		PopoverPositionerContext,
		PopoverRootContext,
	} from "./popover-context.js";
	import type { PopoverPopupProps } from "./popover-types.js";

	// 1. Props
	let {
		id,
		initialFocus,
		finalFocus,
		ref = $bindable(null),
		...rest
	}: PopoverPopupProps = $props();

	// 2. Store and context
	const popover = PopoverRootContext.get("Popover.Popup");
	const positioner = PopoverPositionerContext.get("Popover.Popup");
	const insideToolbar = ToolbarRootContext.getOr(null) !== null;
	// A modal popover traps focus only with a Close part inside this Popup.
	PopoverPopupContext.set(popover);

	// 3. Shared behaviours
	const popup = usePopupElement(popover, () => ({
		id: id ?? undefined,
		initialFocus,
		finalFocus,
	}));

	// 4. Own wiring
	// In a toolbar, the popup's arrow, Home and End keys stay in the popup.
	const onkeydown: KeyboardEventHandler<HTMLElement> = (event) => {
		if (insideToolbar && ROVING_KEYS.indexOf(event.key) !== -1) {
			event.stopPropagation();
		}
	};

	// The popup's keys and the shared behaviour's handle `keydown`, so they are merged here.
	const own = $derived(mergePropsN([{ onkeydown }, popup.props]));
</script>

<!-- The focus guards sit around the Popup's element, with no whitespace between them. -->
{#if popup.guarded}<span {...popup.guardBefore}></span>{/if}<Part
	tag="div"
	bind:ref
	state={positioner.popupState}
	attrs={popupTransitionStateMapping}
	{...own}
	id={partId(id, popover.defaultPopupId)}
	role="dialog"
	{...FOCUSABLE_POPUP_PROPS}
	aria-labelledby={popover.titleId.current}
	aria-describedby={popover.descriptionId.current}
	style={popup.style}
	user={rest}
/>{#if popup.guarded}<span {...popup.guardAfter}></span>{/if}
