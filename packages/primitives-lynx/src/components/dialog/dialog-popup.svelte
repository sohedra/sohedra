<!--
  @component
  A container for the dialog contents. Renders a `<view>` element.
-->
<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { PopupNodeContext } from "../../foundation/popup-base/index.js";
	import { usePopupElement } from "../../foundation/popup/index.js";
	import { dialogPopupStateMapping, DialogPopupCssVariables } from "./dialog-attributes.js";
	import { DialogPortalContext, DialogRootContext } from "./dialog-context.js";
	import type { DialogPopupProps } from "./dialog-types.js";

	// 1. Props
	let { initialFocus, finalFocus, ref = $bindable(null), ...rest }: DialogPopupProps = $props();

	// 2. Store and context
	const dialog = DialogRootContext.get("Dialog.Popup");
	DialogPortalContext.get("Dialog.Popup");
	// Popups rendered in the Popup are the dialog's children in the popup tree.
	PopupNodeContext.set(dialog.popup.nodeId!);

	// 3. Shared behaviours
	const element = usePopupElement(dialog.popup, () => ({
		initialFocus,
		finalFocus,
		startsAtControl: true,
	}));

	// 4. Own wiring
	const { nestedDialogs } = DialogPopupCssVariables;
	// The popup takes its taps, in a layer that lets them through.
	const after = { "event-through": false };
</script>

<Part
	bind:ref
	state={dialog.popupState}
	attrs={dialogPopupStateMapping}
	{...element.props}
	style={`${nestedDialogs}: ${dialog.nestedOpenDialogCount}`}
	user={rest}
	{after}
	hidden={!dialog.popup.mounted}
/>
