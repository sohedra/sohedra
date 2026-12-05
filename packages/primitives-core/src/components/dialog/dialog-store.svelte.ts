import { untrack } from "svelte";

import type { PressType } from "../../foundation/dismiss/index.js";
import {
	ClaimedValue,
	type PlatformEvent,
	type PlatformTypes,
	type REASONS,
	RegisteredViews,
	watch,
} from "../../foundation/kernel/index.js";
import {
	type OpenChangeSource,
	connectHandle,
	POPUP_BEHAVIOR,
	type PopupBehavior,
	PopupStore,
	type PopupStoreDeps,
	type PopupStoreKind,
	type PopupStoreProps,
	pressOpenState,
} from "../../foundation/popup/index.js";
import type { DialogHandle } from "./dialog-handle.js";
import {
	dialogCloseTakesActiveTrigger,
	DIALOG_NAMES,
	dialogModal,
	type DialogOutsidePress,
	dialogOutsidePress,
	dialogPointerDismissalDisabled,
	dismissesOnOutsidePress,
} from "./dialog-rules.js";
import type {
	DialogBackdropState,
	DialogDescriptionState,
	DialogPopupState,
	DialogRootChangeEventDetails,
	DialogTitleState,
	DialogVariant,
	DialogViewportState,
} from "./dialog-types.js";

/** The Dialog.Root props the store reads. The `open` binding is one of the deps. */
export interface DialogStoreProps<Payload, T extends PlatformTypes> extends PopupStoreProps<
	DialogRootChangeEventDetails<T>
> {
	/** The `modal` prop: whether the dialog is modal, or only traps focus. */
	readonly modal: boolean | "trap-focus" | undefined;
	/** The `disablePointerDismissal` prop. */
	readonly disablePointerDismissal: boolean | undefined;
	/** The handle that controls the dialog and its detached triggers. */
	readonly handle?: DialogHandle<Payload> | undefined;
}

/** What a dialog's parent reads of it: how many dialogs, and drawers, are open from it down. */
export interface DialogNestedView {
	/** The open dialogs from this one down, itself included (0 while it is closed). */
	openDialogs(): number;
	/** How many of them are drawers. */
	openDrawers(): number;
	/** The parent's {@link DialogParentView.nestedSession} when this one opened. */
	session(): number | null;
}

/**
 * The dialog a dialog is nested in (rendered inside its Root), as the nested one sees it: the
 * nested one registers its view there, which counts it.
 */
export interface DialogParentView {
	/** Registers a nested dialog's view; returns its release. */
	registerNested(view: DialogNestedView): () => void;
	/**
	 * Which opening a nested dialog that opens now belongs to: it counts only within it. `null`
	 * while closed and unmounted, so a dialog that opens then never counts.
	 */
	readonly nestedSession: number | null;
}

/** What a dialog is given once, from around its Root. The `open` binding is one of them. */
export interface DialogStoreDeps<
	T extends PlatformTypes = PlatformTypes,
> extends PopupStoreDeps<T> {
	/** The dialog this one is nested in, which counts it. */
	readonly parent?: DialogParentView | null | undefined;
	/** The dialog's node in the popup tree, which popups nested in it are children of. */
	readonly nodeId: string;
	/** The node of the popup or dialog this one is rendered in, its parent in the tree. */
	readonly parentNodeId: string | null;
	/**
	 * Which dialog the store backs.
	 * @default 'dialog'
	 */
	readonly variant?: DialogVariant | undefined;
}

type Details<T extends PlatformTypes> = DialogRootChangeEventDetails<T>;

/** Each variant's row of the behaviour table: an alert dialog behaves as a dialog does. */
const DIALOG_BEHAVIOR: Readonly<Record<DialogVariant, PopupBehavior>> = {
	dialog: POPUP_BEHAVIOR.dialog,
	"alert-dialog": POPUP_BEHAVIOR.dialog,
	drawer: POPUP_BEHAVIOR.drawer,
};

/** A dialog's state, shared by its parts through the web's `DialogRootContext`. */
export class DialogStore<Payload = unknown, T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => DialogStoreProps<Payload, T>;
	readonly #variant: DialogVariant;
	readonly #parent: DialogParentView | null;
	readonly #parentNodeId: string | null;

	// 2. Owned objects
	/** The dialog's popup: its open state and pipeline, triggers, dismissal and tree node. */
	readonly popup: PopupStore<Payload, T, Details<T>>;
	/** The id of the Title part in the document, which the popup's `aria-labelledby` names. */
	readonly titleId: ClaimedValue<string>;
	// The dialogs nested in this one, which register their views.
	readonly #nested = new RegisteredViews<DialogNestedView>();
	/** The id of the Description part in the document, which the popup's `aria-describedby` names. */
	readonly descriptionId: ClaimedValue<string>;

	// Whether outside presses may dismiss: a drawer's swipe-area gesture turns them off until the
	// press after its release. Bookkeeping read on each press; nothing renders it.
	#outsidePressSuspended = false;
	// The backdrops a press may land on, read on outside presses: bookkeeping nothing renders.
	#backdropElement: T["element"] | null = $state.raw(null);
	#internalBackdropElement: T["element"] | null = $state.raw(null);

	// 3. State. `$derived.by` because `#props` and `#variant` are assigned in the
	// constructor, after these initialisers.
	// The open dialogs nested in this one (and the drawers among them), from the views of those
	// that opened in this opening: a handle-backed Root stays connected while closed.
	readonly #nestedOpenDialogs: number = $derived.by(() => this.#nestedSum((v) => v.openDialogs()));
	readonly #nestedOpenDrawers: number = $derived.by(() => this.#nestedSum((v) => v.openDrawers()));
	// What the dialog this one is nested in reads of it.
	readonly #asNested: DialogNestedView = {
		openDialogs: () => (this.popup.open ? this.#nestedOpenDialogs + 1 : 0),
		openDrawers: () =>
			this.popup.open ? this.#nestedOpenDrawers + (this.#variant === "drawer" ? 1 : 0) : 0,
		session: () => this.#parentSession,
	};
	// The parent's session when this dialog last opened.
	#parentSession: number | null = $state(null);
	// Counts this dialog's openings from unmounted; nested dialogs from an earlier one don't count.
	#session = $state(0);
	/** `true` and `'trap-focus'` trap focus; only `true` also locks scroll and blocks the page. */
	readonly modal: boolean | "trap-focus" = $derived.by(() =>
		dialogModal(this.#variant, this.#props().modal),
	);
	/** Whether an outside press (or, for a non-modal dialog, focus moving out) keeps it open. */
	readonly disablePointerDismissal: boolean = $derived.by(() =>
		dialogPointerDismissalDisabled(this.#variant, this.#props().disablePointerDismissal),
	);
	/** Whether no dialog nested in this one is open: only the topmost dialog is dismissed. */
	readonly isTopmost: boolean = $derived.by(() => this.#nestedOpenDialogs === 0);
	/** Whether the page scroll is locked: an open `modal={true}` dialog. */
	readonly scrollLockEnabled: boolean = $derived.by(() => this.popup.open && this.modal === true);
	/** Whether the Portal renders the internal backdrop that blocks the page: a mounted modal. */
	readonly internalBackdropMounted: boolean = $derived.by(
		() => this.popup.mounted && this.modal === true,
	);
	/** Whether the dialog renders a backdrop: its Backdrop part, or the internal one of a modal. */
	readonly hasBackdrop: boolean = $derived.by(
		() => this.#internalBackdropElement != null || this.#backdropElement != null,
	);
	/** Which press dismisses, live for the backdrop and `modal` (see `dialogOutsidePress`). */
	readonly outsidePressEvent: PressType | { mouse: PressType; touch: PressType } = $derived.by(() =>
		dialogOutsidePress(this.hasBackdrop, this.modal),
	);

	/** The Popup part's state. */
	readonly popupState: DialogPopupState = $derived.by(() => ({
		open: this.popup.open,
		nested: this.nestedInDialog,
		transitionStatus: this.popup.transitionStatus,
		nestedDialogOpen: this.#nestedOpenDialogs > 0,
	}));
	/** The Viewport part's state. */
	get viewportState(): DialogViewportState {
		return this.popupState;
	}
	/** The Backdrop part's state. */
	readonly backdropState: DialogBackdropState = $derived.by(() => ({
		open: this.popup.open,
		transitionStatus: this.popup.transitionStatus,
	}));
	/** The Title part's state: it has no fields. */
	readonly titleState: DialogTitleState = {};
	/** The Description part's state: it has no fields. */
	readonly descriptionState: DialogDescriptionState = {};

	/** Pure: reads no context. `props` is called inside the deriveds, so each prop stays reactive. */
	constructor(props: () => DialogStoreProps<Payload, T>, deps: DialogStoreDeps<T>) {
		const variant = deps.variant ?? "dialog";
		const kind: PopupStoreKind = {
			name: DIALOG_NAMES[variant],
			behavior: DIALOG_BEHAVIOR[variant],
		};
		this.#props = props;
		this.#variant = variant;
		this.#parent = deps.parent ?? null;
		this.#parentNodeId = deps.parentNodeId;
		// A close without a trigger takes the active one; an unmounted dialog starts a new session,
		// so its nested dialogs stop counting. The press type follows the backdrop and `modal`.
		this.popup = new PopupStore(props, {
			...deps,
			fixedNodeId: deps.nodeId,
			kind,
			hooks: {
				close: ({ next, details }) => {
					const activeId = this.popup.activeTriggerId;
					if (dialogCloseTakesActiveTrigger(next, details.trigger != null, activeId)) {
						details.trigger = this.popup.activeTriggerElement ?? undefined;
					}
				},
				unmounted: () => {
					this.#session += 1;
				},
			},
			answers: {
				focusManagerModal: () => this.modal !== false,
				closeOnFocusOut: () => !this.disablePointerDismissal,
				dismissProps: () => ({ outsidePressEvent: this.outsidePressEvent }),
			},
		});
		const expected = () => true;
		this.titleId = new ClaimedValue({ reserved: `${deps.defaultPopupId}-title`, expected });
		this.descriptionId = new ClaimedValue({
			reserved: `${deps.defaultPopupId}-description`,
			expected,
		});
	}

	/** The popup's role. */
	get role(): "dialog" | "alertdialog" {
		return this.#variant === "alert-dialog" ? "alertdialog" : "dialog";
	}

	/** The handle that controls the dialog and its detached triggers. */
	get handle(): DialogHandle<Payload> | undefined {
		return this.#props().handle;
	}

	/** Whether the dialog is nested in another dialog (`data-nested`). */
	get nestedInDialog(): boolean {
		return this.#parent !== null;
	}

	/** How many dialogs nested in this one are open (`--nested-dialogs`). */
	get nestedOpenDialogCount(): number {
		return this.#nestedOpenDialogs;
	}

	/** How many of the dialogs nested in this one that are open are drawers (`--nested-drawers`). */
	get nestedOpenDrawerCount(): number {
		return this.#nestedOpenDrawers;
	}

	/** The Backdrop part's element, if one is rendered. */
	get backdropElement(): T["element"] | null {
		return this.#backdropElement;
	}

	/** The internal backdrop's element, while a modal dialog renders it. */
	get internalBackdropElement(): T["element"] | null {
		return this.#internalBackdropElement;
	}

	// The sum of one count over the registered nested dialogs, while this one is open or mounted.
	#nestedSum(count: (view: DialogNestedView) => number): number {
		const session = this.nestedSession;
		return this.#nested.all.reduce(
			(sum, view) => (view.session() === session && session !== null ? sum + count(view) : sum),
			0,
		);
	}

	/** Which opening a nested dialog that opens now belongs to (see {@link DialogParentView}). */
	get nestedSession(): number | null {
		return this.popup.open || this.popup.mounted ? this.#session : null;
	}

	/** Whether the Backdrop part renders: a nested dialog's only with `forceRender`. */
	rendersBackdrop(forceRender: boolean): boolean {
		return forceRender || !this.nestedInDialog;
	}

	/** Whether an outside press closes the dialog (see `dismissesOnOutsidePress`). */
	dismissesOnOutsidePress(press: DialogOutsidePress): boolean {
		return dismissesOnOutsidePress(press, {
			suspended: this.#outsidePressSuspended,
			topmost: this.isTopmost,
			disablePointerDismissal: this.disablePointerDismissal,
			modal: this.modal,
		});
	}

	/**
	 * The open state a trigger press asks for: opens a closed dialog or one owned by another
	 * trigger, and closes it from the owning trigger.
	 */
	pressOpen(isAnchor: boolean): boolean {
		return pressOpenState(this.popup.open, isAnchor, this.popup.openEventType, true);
	}

	// 4. Intents
	/**
	 * A press on a trigger: opens the dialog, or closes it from the trigger that owns it.
	 * `element` is the trigger that was pressed. Returns whether it changed.
	 */
	pressTrigger = (
		element: T["element"],
		details: Omit<Details<T>, "preventUnmountOnClose">,
		source: OpenChangeSource,
	): boolean =>
		this.popup.setOpen(this.pressOpen(this.popup.anchorElement === element), details, source);

	/** A close from outside a trigger: `close()` on the Root or the handle. */
	close = (details: Omit<Details<T>, "preventUnmountOnClose">): boolean =>
		this.popup.setOpen(false, details);

	/** A press on a Close part: closes an open dialog; refused while it is closed. */
	pressClose = (details: Omit<Details<T>, "preventUnmountOnClose">): boolean =>
		this.popup.open && this.popup.setOpen(false, details);

	/** Records the Backdrop part's element (or `null` when it goes away). */
	setBackdropElement = (element: T["element"] | null): void => {
		this.#backdropElement = element;
	};

	/** Records the internal backdrop's element (or `null` when it goes away). */
	setInternalBackdropElement = (element: T["element"] | null): void => {
		this.#internalBackdropElement = element;
	};

	/**
	 * Turns outside-press dismissal off (`true`) or back on: a drawer's swipe area keeps the press
	 * that ends its opening gesture from dismissing the drawer it opened.
	 */
	suspendOutsidePress = (suspended: boolean): void => {
		this.#outsidePressSuspended = suspended;
	};

	/** A dialog nested in this one registers its view, which counts it; returns its release. */
	registerNested = (view: DialogNestedView): (() => void) => this.#nested.register(view);

	/** For a handle: opens without a trigger, with `payload` for the Root's `children`. */
	openWithPayload = (
		payload: Payload,
		event: PlatformEvent<T, typeof REASONS.imperativeAction>,
	): void => {
		this.popup.applyTriggerData({ payload });
		this.popup.openImperatively(true, event, undefined);
	};

	// 5. Lifetime. Called once by the Root.
	/** Starts the store's effects. Call once, while the Root initialises. */
	connect(): void {
		this.popup.connect();
		connectHandle(this, () => this.handle);
		this.titleId.connect();
		this.descriptionId.connect();
		// The dialog is a node of the popup tree while its Root is mounted.
		$effect(() => this.popup.joinPopupTree(this.popup.nodeId!, this.#parentNodeId));
		const parent = this.#parent;
		if (parent) {
			// The dialog this one is nested in counts it while it is connected.
			$effect(() => untrack(() => parent.registerNested(this.#asNested)));
			// Each opening records the parent's opening it happens in, which it counts within.
			watch.pre(
				() => this.popup.open,
				(open) => {
					if (open) {
						this.#parentSession = parent.nestedSession;
					}
				},
			);
		}
	}
}
