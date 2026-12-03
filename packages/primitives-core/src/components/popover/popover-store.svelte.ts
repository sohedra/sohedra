import { untrack } from "svelte";

import type { PressType } from "../../foundation/dismiss/index.js";
import {
	ClaimedValue,
	type Platform,
	type PlatformTypes,
	REASONS,
	Timeout,
} from "../../foundation/kernel/index.js";
import {
	type ClosePartCount,
	closePartCount,
	type OpenChangeSource,
	POPUP_BEHAVIOR,
	type PopupRequest,
	PopupStore,
	type PopupStoreDeps,
	type PopupStoreKind,
	type PopupStoreProps,
	type PopupTriggerData,
	pressOpenState,
} from "../../foundation/popup/index.js";
import type { PopoverHandle } from "./popover-handle.js";
import {
	closeTakesActiveTrigger,
	isTouchPressOpen,
	PATIENT_CLICK_THRESHOLD,
	popoverInstantType,
	popoverOutsidePress,
	triggerHasFocusGuards,
} from "./popover-rules.js";
import type {
	PopoverBackdropState,
	PopoverCloseState,
	PopoverDescriptionState,
	PopoverRootChangeEventDetails,
	PopoverTitleState,
} from "./popover-types.js";

/** The Popover.Root props the store reads. The `open` binding is one of the deps. */
export interface PopoverStoreProps<Payload, T extends PlatformTypes> extends PopupStoreProps<
	PopoverRootChangeEventDetails<T>
> {
	/** The `modal` prop. */
	readonly modal: boolean | "trap-focus" | undefined;
	/** The handle that controls the popover and its detached triggers. */
	readonly handle?: PopoverHandle<Payload> | undefined;
}

/** What a popover is given once: the popup's deps. The `open` binding is one of them. */
export type PopoverStoreDeps<T extends PlatformTypes = PlatformTypes> = PopupStoreDeps<T>;

/** Data the trigger that owns the popup forwards to it. */
export interface PopoverTriggerData<Payload> extends PopupTriggerData<Payload> {
	readonly disabled: boolean;
	readonly openOnHover: boolean;
	readonly closeDelay: number;
}

/** What the platform knows about a popover open change, passed with {@link PopoverStore.setOpen}. */
export interface PopoverOpenChangeSource extends OpenChangeSource {
	/** A trigger press without a pointer (Enter or Space): skips transitions (`instant: 'click'`). */
	readonly keyboardClick?: boolean | undefined;
}

type Details<T extends PlatformTypes> = PopoverRootChangeEventDetails<T>;

/** Popover's kind of popup: its name and its behaviour row. */
const POPOVER_KIND: PopupStoreKind = {
	name: "Popover",
	behavior: POPUP_BEHAVIOR.popover,
};
type Request<T extends PlatformTypes> = PopupRequest<Details<T>, PopoverOpenChangeSource>;

/** A popover's state, shared by its parts through the web's `PopoverRootContext`. */
export class PopoverStore<Payload = unknown, T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => PopoverStoreProps<Payload, T>;

	// 2. Owned objects
	/** The popover's popup: its open state and pipeline, triggers, hover and dismissal. */
	readonly popup: PopupStore<
		Payload,
		T,
		Details<T>,
		PopoverOpenChangeSource,
		PopoverTriggerData<Payload>
	>;
	readonly #stickTimeout: Timeout;
	/** Close parts rendered inside the Popup; a modal popover traps focus only with one. */
	readonly closeParts: ClosePartCount = closePartCount();
	/**
	 * The id of the Title part in the document, which the popup's `aria-labelledby` names. The title
	 * renders inside the popup, so the popup names it before the first effects run.
	 */
	readonly titleId: ClaimedValue<string>;
	/** The id of the Description part in the document, which the popup's `aria-describedby` names. */
	readonly descriptionId: ClaimedValue<string>;

	/** Whether a press keeps a hovered popover open. Set by a hover opening; reset on unmount. */
	#stick = true;

	// Forwarded from the trigger that owns the popup.
	#disabled = $state(false);
	#openOnHover = $state(false);
	#closeDelay = $state(0);

	// 3. Public state. `$derived.by` because `#props` is assigned in the constructor, after these
	// initialisers.
	/** The `modal` prop: whether the popover is modal, or only traps focus. */
	readonly modal: boolean | "trap-focus" = $derived.by(() => this.#props().modal ?? false);
	readonly #focusManagerModal: boolean = $derived.by(
		() => this.modal !== false && this.closeParts.count > 0,
	);
	readonly #hoverPopupEnabled: boolean = $derived.by(() => this.#openOnHover && !this.#disabled);
	readonly #focusManagerDisabled: boolean = $derived.by(
		() => !this.popup.mounted || this.popup.openChangeReason === REASONS.triggerHover,
	);
	/**
	 * Whether the Positioner renders the internal backdrop: a `modal={true}` popover that wasn't
	 * opened by hovering.
	 */
	readonly hasInternalBackdrop: boolean = $derived.by(
		() => this.modal === true && this.popup.openChangeReason !== REASONS.triggerHover,
	);
	/** Whether the Positioner renders the internal backdrop now: mounted, with one. */
	readonly internalBackdropMounted: boolean = $derived.by(
		() => this.popup.mounted && this.hasInternalBackdrop,
	);
	readonly #anchoredScrollLockEnabled: boolean = $derived.by(
		() => this.popup.open && this.hasInternalBackdrop,
	);
	/** How an outside press dismisses the popover: the behaviour row's answer, live for `modal`. */
	readonly outsidePressEvent: { mouse: PressType; touch: PressType } = $derived.by(() =>
		popoverOutsidePress(this.modal),
	);

	/** The Backdrop part's state. */
	readonly backdropState: PopoverBackdropState = $derived.by(() => ({
		open: this.popup.open,
		transitionStatus: this.popup.transitionStatus,
	}));
	/** The Title part's state: it has no fields. */
	readonly titleState: PopoverTitleState = {};
	/** The Description part's state: it has no fields. */
	readonly descriptionState: PopoverDescriptionState = {};
	/** The Close part's state: it has no fields. */
	readonly closeState: PopoverCloseState = {};
	/**
	 * Whether the Backdrop lets pointer input through: a hover-opened popover's, so leaving the
	 * popup closes it.
	 */
	readonly backdropPassesPointer: boolean = $derived.by(
		() => this.popup.openChangeReason === REASONS.triggerHover,
	);

	/** Pure: reads no context. `props` is called inside the deriveds, so each prop stays reactive. */
	constructor(props: () => PopoverStoreProps<Payload, T>, deps: PopoverStoreDeps<T>) {
		this.#props = props;
		this.popup = new PopupStore(props, {
			...deps,
			kind: POPOVER_KIND,
			// A close press without a trigger takes the active one; each accepted change sets the
			// stick flag and the instant type.
			hooks: {
				close: (request) => this.#takeActiveTrigger(request),
				opened: (request) => this.#accepted(request),
				closed: (request) => this.#accepted(request),
				openChanged: (open) => {
					if (!open) {
						this.#stickTimeout.clear();
					}
				},
				unmounted: () => {
					this.#stick = true;
				},
			},
			answers: {
				focusManagerModal: () => this.#focusManagerModal,
				hoverPopupEnabled: () => this.#hoverPopupEnabled,
				// Off for a hover-opened popover, which never takes focus.
				focusManagerDisabled: () => this.#focusManagerDisabled,
				anchoredScrollLockEnabled: () => this.#anchoredScrollLockEnabled,
				dismissProps: () => ({ outsidePressEvent: this.outsidePressEvent }),
				closeDelay: () => this.#closeDelay,
				// Not after a touch press opened it.
				triggerHoverEnabled: (openOnHover) => openOnHover && !this.isTouchPressOpen(openOnHover),
				// Not while a hover holds the popover open.
				hasTriggerFocusGuards: (triggerId) =>
					triggerHasFocusGuards(
						this.popup.activeTrigger.isOpenedBy(triggerId),
						this.popup.focusManagerModal,
						this.popup.openChangeReason,
					),
			},
			applyTriggerData: (data) => {
				this.#disabled = data.disabled;
				this.#openOnHover = data.openOnHover;
				this.#closeDelay = data.closeDelay;
			},
			handleStore: this,
		});
		this.#stickTimeout = new Timeout(deps.platform.scheduler);
		const expected = () => true;
		this.titleId = new ClaimedValue({ reserved: `${deps.defaultPopupId}-title`, expected });
		this.descriptionId = new ClaimedValue({
			reserved: `${deps.defaultPopupId}-description`,
			expected,
		});
	}

	// A handle holds the kind's store, and reads these of its popup.
	/** Whether the popover is open. */
	get open(): boolean {
		return this.popup.open;
	}

	/** The popover's registered triggers. */
	get triggers(): PopoverStore<Payload, T>["popup"]["triggers"] {
		return this.popup.triggers;
	}

	/** The platform the popover runs on. */
	get platform(): Platform<T> {
		return this.popup.platform;
	}

	/** For a handle: an imperative open change. */
	get openImperatively(): PopoverStore<Payload, T>["popup"]["openImperatively"] {
		return this.popup.openImperatively;
	}

	/** Whether the owning trigger is disabled. */
	get disabled(): boolean {
		return this.#disabled;
	}

	/** Whether the owning trigger opens the popover on hover. */
	get openOnHover(): boolean {
		return this.#openOnHover;
	}

	/** The handle that controls the popover and its detached triggers. */
	get handle(): PopoverHandle<Payload> | undefined {
		return this.#props().handle;
	}

	/**
	 * Whether a trigger press keeps a hover-opened popover open (an impatient click). A fact of
	 * the opening: only read when a trigger is pressed, so it isn't reactive.
	 */
	get stickIfOpen(): boolean {
		return this.#stick;
	}

	/** Whether a hover-enabled popover was opened by a touch press. */
	isTouchPressOpen(openOnHover: boolean): boolean {
		return isTouchPressOpen(openOnHover, this.popup.openMethod, this.popup.openChangeReason);
	}

	/**
	 * The open state a trigger press asks for: opens a closed popup or one owned by another
	 * trigger; on the owning trigger, closes it, unless it was hover-opened within the
	 * patient-click threshold.
	 */
	pressOpen(isAnchor: boolean): boolean {
		return untrack(() =>
			pressOpenState(this.popup.open, isAnchor, this.popup.openEventType, this.stickIfOpen),
		);
	}

	// 4. Intents
	/**
	 * A press on a trigger: opens the popover, closes it from the trigger that owns it, or pins one
	 * that hover opened. `element` is the trigger that was pressed. Returns whether it changed.
	 */
	pressTrigger = (
		element: T["element"],
		details: Omit<Details<T>, "preventUnmountOnClose">,
		source: PopoverOpenChangeSource,
	): boolean =>
		this.popup.setOpen(this.pressOpen(this.popup.anchorElement === element), details, source);

	/** A close from outside a trigger: a Close part, or `close()` on the Root or the handle. */
	close = (details: Omit<Details<T>, "preventUnmountOnClose">): boolean =>
		this.popup.setOpen(false, details);

	/** A close press without a trigger: the change takes the active one. */
	#takeActiveTrigger({ next, details }: Request<T>): void {
		const activeTriggerId = this.popup.activeTriggerId;
		if (closeTakesActiveTrigger(next, details.reason, details.trigger != null, activeTriggerId)) {
			details.trigger =
				this.popup.triggers.getById(activeTriggerId as string) ??
				this.popup.activeTriggerElement ??
				undefined;
		}
	}

	/** An accepted change, after the commit. */
	#accepted({ next, details, source }: Request<T>): void {
		if (details.reason === REASONS.triggerHover) {
			// Only a "patient" click closes a hover-opened popover: one within the threshold sticks.
			this.#stick = true;
			this.#stickTimeout.start(PATIENT_CLICK_THRESHOLD, () => {
				this.#stick = false;
			});
		}
		this.popup.setInstantType(
			popoverInstantType(next, details.reason, source.keyboardClick === true),
		);
	}

	// 5. Lifetime. Called once by Popover.Root.
	/** Starts the store's effects. Call once, while the Root initialises. */
	connect(): void {
		this.popup.connect();
		this.titleId.connect();
		this.descriptionId.connect();
		// The stick timer never outlives the Root.
		$effect(() => this.#stickTimeout.clear);
	}
}
