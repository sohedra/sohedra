import type { PressType } from "../../foundation/dismiss/index.js";
import {
	ClaimedValue,
	type PlatformTypes,
	REASONS,
	Timeout,
	type Scheduler,
} from "../../foundation/kernel/index.js";
import type { OpenChangeFacts } from "../../foundation/popup-base/index.js";
import {
	type ClosePartCount,
	closePartCount,
	connectHandle,
	PopupStore,
	type PopupStoreKind,
	pressOpenState,
} from "../../foundation/popup/index.js";
import { POPOVER_BEHAVIOR } from "./popover-behavior.js";
import type { PopoverHandle } from "./popover-handle.js";
import {
	isTouchPressOpen,
	PATIENT_CLICK_THRESHOLD,
	popoverOutsidePress,
	triggerHasFocusGuards,
} from "./popover-rules.js";
import type {
	PopoverBackdropState,
	PopoverCloseState,
	PopoverDescriptionState,
	PopoverTitleState,
	PopoverStoreProps,
	PopoverStoreDeps,
	PopoverTriggerData,
	Details,
	Request,
} from "./popover-types.js";

/** Popover's kind of popup: its name and its behaviour row. */
const POPOVER_KIND: PopupStoreKind = {
	name: "Popover",
	behavior: POPOVER_BEHAVIOR,
};

/** A popover's state, shared by its parts through the web's `PopoverRootContext`. */
export class PopoverStore<Payload = unknown, T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => PopoverStoreProps<Payload, T>;
	readonly #scheduler: Scheduler;

	// 2. Owned objects
	/** The popover's popup: its open state and pipeline, triggers, hover and dismissal. */
	readonly popup: PopupStore<Payload, T, Details<T>, OpenChangeFacts, PopoverTriggerData<Payload>>;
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

	// 3. State. `$derived.by` because `#props` is assigned in the constructor, after these
	// initialisers.
	/** The `modal` prop: whether the popover is modal, or only traps focus. */
	readonly modal: boolean | "trap-focus" = $derived.by(() => this.#props().modal ?? false);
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
		this.#scheduler = deps.platform.scheduler;
		this.popup = new PopupStore(props, {
			...deps,
			kind: POPOVER_KIND,
			// Each accepted change sets the stick flag and the instant type.
			hooks: {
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
				focusManagerModal: () => this.modal !== false && this.closeParts.count > 0,
				hoverPopupEnabled: () => this.#openOnHover && !this.#disabled,
				// Off for a hover-opened popover, which never takes focus.
				focusManagerDisabled: () =>
					!this.popup.mounted || this.popup.openChangeReason === REASONS.triggerHover,
				anchoredScrollLockEnabled: () => this.popup.open && this.hasInternalBackdrop,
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
		});
		this.#stickTimeout = new Timeout(deps.platform.scheduler);
		const expected = () => true;
		this.titleId = new ClaimedValue({ reserved: `${deps.defaultPopupId}-title`, expected });
		this.descriptionId = new ClaimedValue({
			reserved: `${deps.defaultPopupId}-description`,
			expected,
		});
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
		return pressOpenState(this.popup.open, isAnchor, this.popup.openEventType, this.stickIfOpen);
	}

	// 4. Intents
	/**
	 * A press on a trigger: opens the popover, closes it from the trigger that owns it, or pins one
	 * that hover opened; refused while that trigger is disabled. Returns whether it changed.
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

	/** A close from outside a trigger: a Close part, or `close()` on the Root or the handle. */
	close = (details: Omit<Details<T>, "preventUnmountOnClose">): boolean =>
		this.popup.setOpen(false, details);

	/** A press on a Close part: closes the popover, refused while the part is disabled. */
	pressClose = (
		close: { readonly disabled: boolean },
		details: Omit<Details<T>, "preventUnmountOnClose">,
	): boolean => !close.disabled && this.close(details);

	/** An accepted change, after the commit: the row set its instant type, unless focus left. */
	#accepted({ details }: Request<T>): void {
		if (details.reason === REASONS.triggerHover) {
			// Only a "patient" click closes a hover-opened popover: one within the threshold sticks.
			this.#stick = true;
			this.#stickTimeout.start(PATIENT_CLICK_THRESHOLD, () => {
				this.#stick = false;
			});
		}
		if (details.reason === REASONS.focusOut) {
			this.popup.setInstantType("focus");
		}
	}

	// 5. Lifetime. Called once by Popover.Root.
	/** Starts the store's effects. Call once, while the Root initialises. */
	connect(): void {
		this.popup.connect();
		connectHandle(this, { handle: () => this.handle, scheduler: this.#scheduler });
		this.titleId.connect();
		this.descriptionId.connect();
		// The stick timer never outlives the Root.
		$effect(() => this.#stickTimeout.clear);
	}
}
