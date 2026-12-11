// A DialogStore as Dialog.Root builds it, and a DrawerStore over its own DialogStore as Drawer.Root
// builds them, on the fake platform: for the tests of Dialog, AlertDialog and Drawer.
import { flushSync } from "svelte";

import {
	type DialogParentView,
	DialogStore,
	type DialogStoreProps,
	type DialogVariant,
} from "../../src/components/dialog/index.js";
import {
	type DrawerProviderStore,
	DrawerStore,
	type DrawerStoreProps,
} from "../../src/components/drawer/index.js";
import { bound, type PlatformTypes } from "../../src/foundation/kernel/index.js";
import { PopupTree } from "../../src/foundation/popup-base/index.js";
import { root } from "./kit-effects.svelte.js";
import { createFakePlatform } from "./kit-fake-platform.js";

type Props = DialogStoreProps<unknown, PlatformTypes> & { open: boolean | undefined };

/** Dialog.Root's props as `$state`, the way the component exposes them, with the binding. */
export type DialogProps = { -readonly [K in keyof Props]: Props[K] };

export interface DialogOptions {
	/** Which dialog the store backs. */
	readonly variant?: DialogVariant;
	/** The dialog this one is nested in. */
	readonly parent?: DialogParentView | null;
	/** The tree the Root renders in (a popover's, for a dialog nested in it); its own unless given. */
	readonly tree?: PopupTree;
	/** The dialog's node in the tree, and the node it is under. */
	readonly nodeId?: string;
	readonly parentNodeId?: string | null;
}

/**
 * A DialogStore over `$state` props with `open` bound to them, on a fake platform and a tree of its
 * own unless given. `disconnect` tears down what `connect()` set up, as the Root unmounting does;
 * it also runs when the test finishes.
 */
export function createDialog(initial: Partial<DialogProps> = {}, options: DialogOptions = {}) {
	const props = $state<DialogProps>({
		open: undefined,
		defaultOpen: undefined,
		triggerId: undefined,
		defaultTriggerId: undefined,
		onOpenChange: undefined,
		onOpenChangeComplete: undefined,
		modal: undefined,
		disablePointerDismissal: undefined,
		...initial,
	});
	const platform = createFakePlatform();
	const store = new DialogStore(() => props, {
		open: bound(
			() => props.open,
			(next) => (props.open = next),
		),
		defaultPopupId: "popup",
		tree: options.tree ?? new PopupTree(),
		nested: options.parent != null || options.parentNodeId != null,
		parent: options.parent,
		platform,
		variant: options.variant,
		nodeId: options.nodeId ?? "node",
		parentNodeId: options.parentNodeId ?? null,
	});
	const disconnect = root(() => store.connect());
	flushSync();
	return { props, store, scheduler: platform.scheduler, disconnect };
}

type DrawerPropsOf = DrawerStoreProps<PlatformTypes> & {
	snapPoint: string | number | null | undefined;
};

/** Drawer.Root's own props as `$state`, with the `snapPoint` binding. */
export type DrawerProps = { -readonly [K in keyof DrawerPropsOf]: DrawerPropsOf[K] };

export interface DrawerOptions {
	/** Whether the drawer starts open (its dialog's `defaultOpen`). */
	readonly open?: boolean;
	/** The drawer this one is nested in. */
	readonly parent?: DrawerStore | null;
	/** The Drawer.Provider around it. */
	readonly provider?: DrawerProviderStore | null;
}

/**
 * A DrawerStore over `$state` props with `snapPoint` bound to them, and the DialogStore it drives,
 * whose `onOpenChange` is the drawer's, as Drawer.Root builds them. Both are connected in an effect
 * root that is destroyed when the test finishes. Open by default.
 */
export function createDrawer(initial: Partial<DrawerProps> = {}, options: DrawerOptions = {}) {
	const props = $state<DrawerProps>({
		swipeDirection: undefined,
		snapPoints: undefined,
		snapToSequentialPoints: undefined,
		snapPoint: undefined,
		defaultSnapPoint: undefined,
		onSnapPointChange: undefined,
		onOpenChange: undefined,
		...initial,
	});
	// The dialog's `onOpenChange` is the drawer's, which is made after it.
	const holder: { drawer?: DrawerStore } = {};
	const dialogProps = $state({
		open: undefined as boolean | undefined,
		defaultOpen: options.open ?? true,
		triggerId: undefined,
		defaultTriggerId: undefined,
		onOpenChangeComplete: undefined,
		modal: undefined,
		disablePointerDismissal: undefined,
		get onOpenChange() {
			return holder.drawer!.handleOpenChange as never;
		},
	});
	const dialog = new DialogStore(() => dialogProps, {
		open: bound(
			() => dialogProps.open,
			(next) => (dialogProps.open = next),
		),
		defaultPopupId: "popup",
		tree: new PopupTree(),
		nested: false,
		parent: options.parent?.dialog ?? null,
		platform: createFakePlatform(),
		variant: "drawer",
		nodeId: "node",
		parentNodeId: null,
	});
	const drawer = new DrawerStore(() => props, {
		snapPoint: bound(
			() => props.snapPoint,
			(next) => (props.snapPoint = next),
		),
		dialog,
		parent: options.parent ?? null,
		provider: options.provider ?? null,
	});
	holder.drawer = drawer;
	root(() => {
		dialog.connect();
		drawer.connect();
	});
	flushSync();
	return { props, drawer, dialog };
}
