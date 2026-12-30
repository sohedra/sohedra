<!--
  @component
  A container for the dialog contents. Renders a `<box>` element.
-->
<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { PopupNodeContext } from "../../foundation/popup-base/index.js";
	import { usePopupElement } from "../../foundation/popup/index.js";
	import { DialogPortalContext, DialogRootContext } from "./dialog-context.js";
	import { useLiesInPortal } from "./dialog-popup-place.js";
	import type { DialogPopupProps } from "./dialog-types.js";

	// 1. Props
	let { initialFocus, finalFocus, ref = $bindable(null), ...rest }: DialogPopupProps = $props();

	// 2. Store and context
	const dialog = DialogRootContext.get("Dialog.Popup");
	DialogPortalContext.get("Dialog.Popup");
	// Popups rendered in the Popup are the dialog's children in the popup tree.
	PopupNodeContext.set(dialog.popup.nodeId!);

	// 3. Shared behaviours
	const element = usePopupElement(dialog.popup, () => ({ initialFocus, finalFocus }));
	const liesInPortal = useLiesInPortal(dialog);
</script>

<Part
	bind:ref
	state={dialog.popupState}
	focusable
	position={liesInPortal() ? "absolute" : undefined}
	{@attach element.attach}
	user={rest}
	hidden={!dialog.popup.mounted}
/>
