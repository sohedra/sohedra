import { untrack } from "svelte";

import type { PressType } from "../../foundation/dismiss/index.js";
import {
	ClaimedValue,
	type PlatformEvent,
	type PlatformTypes,
	type REASONS,
	RegisteredViews,
	watch,
	type Scheduler,
} from "../../foundation/kernel/index.js";
import type { OpenChangeFacts } from "../../foundation/popup-base/index.js";
import {
	connectHandle,
	type PopupBehavior,
	PopupStore,
	type PopupStoreKind,
	pressOpenState,
} from "../../foundation/popup/index.js";
import { DIALOG_BEHAVIOR, DRAWER_BEHAVIOR } from "./dialog-behavior.js";
import type { DialogHandle } from "./dialog-handle.js";
import {
	DIALOG_NAMES,
	dialogModal,
	dialogOutsidePress,
	dialogPointerDismissalDisabled,
	dismissesOnOutsidePress,
} from "./dialog-rules.js";
import type {
	DialogBackdropState,
	DialogDescriptionState,
	DialogPopupState,
	DialogTitleState,
	DialogVariant,
	DialogViewportState,
	DialogStoreProps,
	DialogNestedView,
	DialogParentView,
	DialogStoreDeps,
	Details,
	DialogOutsidePress,
} from "./dialog-types.js";

/** Each variant's behavior row: an alert dialog behaves as a dialog does. */
const VARIANT_BEHAVIOR: Readonly<Record<DialogVariant, PopupBehavior>> = {
	dialog: DIALOG_BEHAVIOR,
	"alert-dialog": DIALOG_BEHAVIOR,
	drawer: DRAWER_BEHAVIOR,
};

/** A dialog's state, shared by its parts through the web's `DialogRootContext`. */
export class DialogStore<Payload = unknown, T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => DialogStoreProps<Payload, T>;
	readonly #scheduler: Scheduler;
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
			behavior: VARIANT_BEHAVIOR[variant],
		};
		this.#props = props;
		this.#scheduler = deps.platform.scheduler;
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
	 * A press on a trigger: opens the dialog, or closes it from the trigger that owns it; refused
	 * while that trigger is disabled. Returns whether it changed.
	 */
	pressTrigger = (
		trigger: { readonly element: T["element"]; readonly disabled: boolean },
		details: Omit<Details<T>, "preventUnmountOnClose">,
		source: OpenChangeFacts,
	): boolean =>
		!trigger.disabled &&
		this.popup.setOpen(
			this.pressOpen(this.popup.anchorElement === trigger.element),
			details,
			source,
		);

	/** A close from outside a trigger: `close()` on the Root or the handle. */
	close = (details: Omit<Details<T>, "preventUnmountOnClose">): boolean =>
		this.popup.setOpen(false, details);

	/** A press on a Close part: closes an open dialog; refused while the part is disabled. */
	pressClose = (
		close: { readonly disabled: boolean },
		details: Omit<Details<T>, "preventUnmountOnClose">,
	): boolean => !close.disabled && this.popup.open && this.popup.setOpen(false, details);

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
		connectHandle(this, { handle: () => this.handle, scheduler: this.#scheduler });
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
