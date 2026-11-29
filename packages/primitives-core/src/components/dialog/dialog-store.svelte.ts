import { untrack } from "svelte";

import type { DismissInteractionProps, PressType } from "../../foundation/dismiss/index.js";
import {
	ClaimedValue,
	type PlatformEvent,
	type PlatformTypes,
	type REASONS,
} from "../../foundation/kernel/index.js";
import {
	type InteractionType,
	type OpenChangeSource,
	POPUP_BEHAVIOR,
	type PopupHooks,
	PopupStore,
	type PopupStoreDeps,
	type PopupStoreKind,
	type PopupStoreProps,
	type PopupTriggerData,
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

/**
 * The dialog a dialog is nested in (rendered inside its Root), as the nested one sees it: it
 * reports there how many dialogs are open from it down.
 */
export interface DialogParentView {
	/** A nested dialog reports how many dialogs, and how many drawers, are open from it down. */
	reportNestedOpen(count: number, drawerCount: number): void;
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

/** A dialog's state, shared by its parts through the web's `DialogRootContext`. */
export class DialogStore<
	Payload = unknown,
	T extends PlatformTypes = PlatformTypes,
> extends PopupStore<Payload, T, Details<T>> {
	// 1. Inputs
	readonly #props: () => DialogStoreProps<Payload, T>;
	readonly #variant: DialogVariant;
	readonly #parent: DialogParentView | null;
	readonly #nodeId: string;
	readonly #parentNodeId: string | null;

	/**
	 * What Dialog adds to the open pipeline: a close without a trigger takes the active one, and an
	 * unmounted dialog forgets its nested dialogs.
	 */
	protected readonly hooks: PopupHooks<Details<T>, {}, this> = {
		close: (request) => {
			const { details } = request;
			if (
				dialogCloseTakesActiveTrigger(request.next, details.trigger != null, this.activeTriggerId)
			) {
				details.trigger = this.activeTriggerElement ?? undefined;
			}
		},
		unmounted: () => {
			this.#nestedOpenDialogs = 0;
			this.#nestedOpenDrawers = 0;
		},
	};

	// 2. Owned objects
	/** The id of the Title part in the document, which the popup's `aria-labelledby` names. */
	readonly titleId: ClaimedValue<string>;
	/** The id of the Description part in the document, which the popup's `aria-describedby` names. */
	readonly descriptionId: ClaimedValue<string>;

	// Dialogs nested in this one that are open (and how many of them are drawers), counted by their
	// own stores.
	#nestedOpenDialogs = $state(0);
	#nestedOpenDrawers = $state(0);
	// Whether outside presses may dismiss: a drawer's swipe-area gesture turns them off until the
	// press after its release. Bookkeeping read on each press; nothing renders it.
	#outsidePressSuspended = false;
	// The backdrops a press may land on, read on outside presses: bookkeeping nothing renders.
	#backdropElement: T["element"] | null = $state.raw(null);
	#internalBackdropElement: T["element"] | null = $state.raw(null);

	// 3. Public state. `$derived.by` because `#props` and `#variant` are assigned in the
	// constructor, after these initialisers.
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
	/** Whether the Popup traps focus and hides the page from assistive technology. */
	readonly focusManagerModal: boolean = $derived.by(() => this.modal !== false);
	/** Whether the Popup's focus management is off: while unmounted. */
	readonly focusManagerDisabled: boolean = $derived.by(() => !this.mounted);
	/** Whether focus moving out of a non-modal dialog closes it. */
	readonly closeOnFocusOut: boolean = $derived.by(() => !this.disablePointerDismissal);
	/** Whether the page scroll is locked: an open `modal={true}` dialog. */
	readonly scrollLockEnabled: boolean = $derived.by(() => this.open && this.modal === true);
	/** Whether the Portal renders the internal backdrop that blocks the page: a mounted modal. */
	readonly internalBackdropMounted: boolean = $derived.by(
		() => this.mounted && this.modal === true,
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
		open: this.open,
		nested: this.nestedInDialog,
		transitionStatus: this.transitionStatus,
		nestedDialogOpen: this.#nestedOpenDialogs > 0,
	}));
	/** The Viewport part's state. */
	readonly viewportState: DialogViewportState = $derived.by(() => this.popupState);
	/** The Backdrop part's state. */
	readonly backdropState: DialogBackdropState = $derived.by(() => ({
		open: this.open,
		transitionStatus: this.transitionStatus,
	}));
	/** The Title part's state: it has no fields. */
	readonly titleState: DialogTitleState = {};
	/** The Description part's state: it has no fields. */
	readonly descriptionState: DialogDescriptionState = {};

	// A dialog has no Positioner and no hover: the answers its shared wiring reads.
	/** Hovering never keeps a dialog open. */
	readonly hoverPopupEnabled = false;
	/** A dialog has no hover close delay. */
	readonly closeDelay = 0;
	/** A dialog locks the page scroll itself, not through a Positioner. */
	readonly anchoredScrollLockEnabled = false;
	/** A dialog has no Positioner to let pointer input through. */
	readonly positionerIgnoresPointer = false;
	/** A dialog has no Positioner to make inert. */
	readonly positionerInert = false;

	/** Pure: reads no context. `props` is called inside the deriveds, so each prop stays reactive. */
	constructor(props: () => DialogStoreProps<Payload, T>, deps: DialogStoreDeps<T>) {
		const variant = deps.variant ?? "dialog";
		const kind: PopupStoreKind = { name: DIALOG_NAMES[variant], behavior: POPUP_BEHAVIOR.dialog };
		super(props, { ...deps, kind });
		this.#props = props;
		this.#variant = variant;
		this.#parent = deps.parent ?? null;
		this.#nodeId = deps.nodeId;
		this.#parentNodeId = deps.parentNodeId;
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

	/** The dialog's node in the popup tree, fixed when its Root is built. */
	override get nodeId(): string {
		return this.#nodeId;
	}

	/** A dialog is placed by its own styles: its popup is the element focus and presses are read in. */
	override get positionerElement(): T["element"] | null {
		return this.popupElement;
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

	/** The press type follows the backdrop and `modal`. */
	protected override get dismissProps(): DismissInteractionProps {
		return { outsidePressEvent: this.outsidePressEvent };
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

	/** Hovering never opens a dialog. */
	triggerHoverEnabled(): boolean {
		return false;
	}

	/** A dialog's trigger renders no focus guards. */
	hasTriggerFocusGuards(): boolean {
		return false;
	}

	/**
	 * The Popup's default initial focus: the popup itself for a drawer, and when opened by touch
	 * (so the virtual keyboard doesn't open); else its first tabbable element (`true`).
	 */
	defaultInitialFocus = (interactionType: InteractionType): T["element"] | null | true =>
		this.#variant === "drawer" || interactionType === "touch" ? this.popupElement : true;

	/** The Popup's initial focus: its `initialFocus` prop when given, else the default. */
	resolveInitialFocus<Target>(
		initialFocus: Target | undefined,
	): Target | ((interactionType: InteractionType) => T["element"] | null | true) {
		return initialFocus === undefined ? this.defaultInitialFocus : initialFocus;
	}

	/**
	 * The open state a trigger press asks for: opens a closed dialog or one owned by another
	 * trigger, and closes it from the owning trigger.
	 */
	pressOpen(isAnchor: boolean): boolean {
		return untrack(() => pressOpenState(this.open, isAnchor, this.openEventType, true));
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
	): boolean => this.setOpen(this.pressOpen(this.anchorElement === element), details, source);

	/** A close from outside a trigger: `close()` on the Root or the handle. */
	close = (details: Omit<Details<T>, "preventUnmountOnClose">): boolean =>
		this.setOpen(false, details);

	/** A press on a Close part: closes an open dialog; refused while it is closed. */
	pressClose = (details: Omit<Details<T>, "preventUnmountOnClose">): boolean =>
		untrack(() => this.open) && this.setOpen(false, details);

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

	/**
	 * A dialog nested in this one reports how many dialogs (and how many drawers) are open from it
	 * down (itself included), or `0` when it closes. Ignored while this dialog is closed and
	 * unmounted (a handle-backed Root stays connected), so the counts don't carry into the next
	 * opening.
	 */
	reportNestedOpen = (count: number, drawerCount: number): void => {
		untrack(() => {
			if (!this.open && !this.mounted) {
				return;
			}
			this.#nestedOpenDialogs = count;
			this.#nestedOpenDrawers = drawerCount;
		});
	};

	/** For a handle: opens without a trigger, with `payload` for the Root's `children`. */
	openWithPayload = (
		payload: Payload,
		event: PlatformEvent<T, typeof REASONS.imperativeAction>,
	): void => {
		this.applyTriggerData({ payload } as PopupTriggerData<Payload>);
		this.openImperatively(true, event, undefined);
	};

	// 5. Lifetime. Called once by the Root.
	/** Starts the store's effects. Call once, while the Root initialises. */
	override connect(): void {
		super.connect();
		this.titleId.connect();
		this.descriptionId.connect();
		// The dialog is a node of the popup tree while its Root is mounted.
		$effect(() => this.joinPopupTree(this.#nodeId, this.#parentNodeId));
		// While open, tells the dialog this one is nested in how many dialogs are open from here down.
		$effect(() => {
			const parent = this.#parent;
			if (!parent || !this.open) {
				return;
			}
			parent.reportNestedOpen(
				this.#nestedOpenDialogs + 1,
				this.#nestedOpenDrawers + (this.#variant === "drawer" ? 1 : 0),
			);
			return () => parent.reportNestedOpen(0, 0);
		});
	}
}
