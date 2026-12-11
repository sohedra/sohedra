<!--
  @component
  Groups all parts of the dialog. Doesn't render its own HTML element.

  Close or unmount it imperatively with `bind:this` and `close()` / `unmount()`.
-->
<script lang="ts" generics="Payload = unknown">
	import { DialogStore } from "@sohedra/primitives-core/dialog";
	import { bound, REASONS, sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import {
		createChangeEventDetails,
		webPlatform,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import { PopupNodeContext } from "../../foundation/popup-base/index.js";
	import {
		PopupDialogContext,
		usePopupRoot,
		usePopupRootDeps,
	} from "../../foundation/popup/index.js";
	import { usePageScrollLock } from "../../foundation/position/index.js";
	import { DialogRootContext } from "./dialog-context.js";
	import { isDialogDismissingPress } from "./dialog-outside-press.js";
	import type { DialogRootProps } from "./dialog-types.js";

	// 1. Props
	let {
		open = $bindable(),
		defaultOpen,
		onOpenChange,
		onOpenChangeComplete,
		modal,
		disablePointerDismissal,
		handle,
		triggerId,
		defaultTriggerId,
		children,
	}: DialogRootProps<Payload> = $props();

	const uid = $props.id();

	// 2. Store and context
	// A dialog rendered inside another dialog is nested in it, and a node of the popup tree whose
	// children are the popups rendered in its Popup.
	const dialog = new DialogStore<Payload, WebTypes>(
		() => ({
			defaultOpen,
			triggerId,
			defaultTriggerId,
			onOpenChange,
			onOpenChangeComplete,
			modal,
			disablePointerDismissal,
			handle,
		}),
		{
			open: bound(
				() => open,
				(next) => (open = next),
			),
			...usePopupRootDeps(sohedraId(uid)),
			parent: DialogRootContext.getOr(null),
			nodeId: sohedraId(`${uid}-node`),
			parentNodeId: PopupNodeContext.getOr(null),
		},
	);
	dialog.connect();
	// A context holds one store whatever its payload type, so readers see the payload as unknown.
	const store = dialog as DialogStore<unknown, WebTypes>;
	DialogRootContext.set(store);
	PopupDialogContext.set(store.popup);

	// 3. Shared behaviours
	usePopupRoot(dialog.popup, { dismissible: (event) => isDialogDismissingPress(store, event) });
	usePageScrollLock(() => ({
		enabled: dialog.scrollLockEnabled,
		element: dialog.popup.popupElement,
	}));

	// 4. Own wiring
	/** Closes the dialog. */
	export function close(): void {
		dialog.close(createChangeEventDetails(REASONS.imperativeAction, webPlatform.events.none()));
	}

	/**
	 * Ends the closing phase after an externally controlled closing animation finishes. Call
	 * `preventUnmountOnClose()` in `onOpenChange` first.
	 */
	export function unmount(): void {
		dialog.popup.unmount();
	}
</script>

{@render children?.({ payload: dialog.popup.payload })}
