<!--
  @component
  A container for the dialog contents. Renders a `<div>` element.
-->
<script lang="ts">
	import { partId } from "@sohedra/primitives-core/foundation/kernel";

	import { createEnclosedCompositeKeyStop } from "../../foundation/composite/index.js";
	import { FOCUSABLE_POPUP_PROPS } from "../../foundation/focus/index.js";
	import { mergeProps, mergeStyles, Part } from "../../foundation/kernel/index.js";
	import { PopupNodeContext } from "../../foundation/popup-base/index.js";
	import { usePopupElement } from "../../foundation/popup/index.js";
	import { MenuPositionerContext } from "../menu/menu-context.js";
	import { dialogPopupStateMapping, DialogPopupCssVariables } from "./dialog-attributes.js";
	import { DialogPortalContext, DialogRootContext } from "./dialog-context.js";
	import type { DialogPopupProps } from "./dialog-types.js";

	// 1. Props
	let { id, initialFocus, finalFocus, ref = $bindable(null), ...rest }: DialogPopupProps = $props();

	// 2. Store and context
	const dialog = DialogRootContext.get("Dialog.Popup");
	DialogPortalContext.get("Dialog.Popup");
	// Popups rendered in the Popup are the dialog's children in the popup tree.
	PopupNodeContext.set(dialog.popup.nodeId!);

	// A dialog inside a menu keeps the menu's keys from it.
	const insideMenu = MenuPositionerContext.getOr(null) !== null;

	// 3. Shared behaviours
	const popup = usePopupElement(dialog.popup, () => ({
		id: id ?? undefined,
		initialFocus,
		finalFocus,
	}));

	// 4. Own wiring
	// The dismissal's handlers and the composite keys kept inside handle the same events.
	const own = mergeProps(popup.props, createEnclosedCompositeKeyStop({ insideMenu }));
	const style = $derived(
		mergeStyles(
			popup.style,
			`${DialogPopupCssVariables.nestedDialogs}: ${dialog.nestedOpenDialogCount}`,
		),
	);
</script>

<!-- The focus guards sit around the Popup's element, with no whitespace between them. -->
{#if popup.guarded}<span {...popup.guardBefore}></span>{/if}<Part
	tag="div"
	bind:ref
	state={dialog.popupState}
	attrs={dialogPopupStateMapping}
	{...own}
	id={partId(id, dialog.popup.defaultPopupId)}
	role={dialog.role}
	{...FOCUSABLE_POPUP_PROPS}
	aria-labelledby={dialog.titleId.current}
	aria-describedby={dialog.descriptionId.current}
	hidden={!dialog.popup.mounted}
	{style}
	user={rest}
/>{#if popup.guarded}<span {...popup.guardAfter}></span>{/if}
