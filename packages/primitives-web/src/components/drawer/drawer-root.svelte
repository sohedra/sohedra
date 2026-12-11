<!--
  @component
  Groups all parts of the drawer. Doesn't render its own HTML element.

  Close or unmount it imperatively with `bind:this` and `close()` / `unmount()`.
-->
<script lang="ts" generics="Payload = unknown">
	import { DialogStore } from "@sohedra/primitives-core/dialog";
	import { DrawerStore } from "@sohedra/primitives-core/drawer";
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
	import { DialogRootContext } from "../dialog/dialog-context.js";
	import { isDialogDismissingPress } from "../dialog/dialog-outside-press.js";
	import { useDrawerCloseWatcher } from "./drawer-close-watcher.svelte.js";
	import { DrawerProviderContext, DrawerRootContext } from "./drawer-context.js";
	import type { DrawerRootProps } from "./drawer-types.js";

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
		swipeDirection,
		snapPoints,
		snapToSequentialPoints,
		snapPoint = $bindable(),
		defaultSnapPoint,
		onSnapPointChange,
		children,
	}: DrawerRootProps<Payload> = $props();

	const uid = $props.id();

	// 2. Store and context
	// As Dialog.Root, with the drawer variant. Its `onOpenChange` is the drawer's, which calls the
	// user's first and then returns the snap point to the default after a close.
	const dialog = new DialogStore<Payload, WebTypes>(
		() => ({
			defaultOpen,
			triggerId,
			defaultTriggerId,
			// A getter: the dialog reads its props while it is built, before the drawer exists.
			get onOpenChange() {
				return drawer.handleOpenChange as typeof onOpenChange;
			},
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
			variant: "drawer",
		},
	);
	// A context holds one store whatever its payload type, so readers see the payload as unknown.
	const store = dialog as DialogStore<unknown, WebTypes>;
	// A drawer rendered inside another drawer reports to it as part of its nested stack.
	const drawer: DrawerStore<WebTypes> = new DrawerStore<WebTypes>(
		() => ({
			swipeDirection,
			snapPoints,
			snapToSequentialPoints,
			defaultSnapPoint,
			onSnapPointChange,
			onOpenChange,
		}),
		{
			snapPoint: bound(
				() => snapPoint,
				(next) => (snapPoint = next),
			),
			dialog: store,
			parent: DrawerRootContext.getOr(null),
			provider: DrawerProviderContext.getOr(null),
		},
	);
	dialog.connect();
	drawer.connect();
	DialogRootContext.set(store);
	PopupDialogContext.set(store.popup);
	DrawerRootContext.set(drawer);

	// 3. Shared behaviours
	usePopupRoot(dialog.popup, { dismissible: (event) => isDialogDismissingPress(store, event) });
	usePageScrollLock(() => ({
		enabled: dialog.scrollLockEnabled,
		element: dialog.popup.popupElement,
	}));
	// Android's back gesture closes the topmost open drawer.
	useDrawerCloseWatcher(drawer);

	// 4. Own wiring
	/** Closes the drawer. */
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
