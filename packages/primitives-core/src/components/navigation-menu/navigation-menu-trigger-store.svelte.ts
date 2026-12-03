import {
	createChangeEventDetails,
	type InteractionEventType,
	type PlatformEvent,
	type PlatformTypes,
	type PointerType,
	REASONS,
	Timeout,
	watch,
} from "../../foundation/kernel/index.js";
import { isClickLikeEventType, type OpenChangeSource } from "../../foundation/popup/index.js";
import {
	type ActivationRects,
	activationDirectionBetween,
	isOpenKey,
	NAVIGATION_MENU_PATIENT_CLICK_THRESHOLD,
} from "./navigation-menu-rules.js";
import type { NavigationMenuStore } from "./navigation-menu-store.svelte.js";
import type {
	NavigationMenuRootChangeEventDetails,
	NavigationMenuTriggerState,
} from "./navigation-menu-types.js";

/** The NavigationMenu.Trigger props the store reads. */
export interface NavigationMenuTriggerStoreProps<T extends PlatformTypes> {
	/** The value of the item the trigger is in. */
	readonly itemValue: unknown;
	/** Whether the trigger ignores user interaction. */
	readonly disabled: boolean;
	/** The trigger element, once mounted. */
	readonly element: T["element"] | null;
}

/** What a trigger is given once. */
export interface NavigationMenuTriggerStoreDeps<T extends PlatformTypes> {
	/** The navigation menu the trigger belongs to. */
	readonly root: NavigationMenuStore<unknown, T>;
}

type EventDetails<T extends PlatformTypes> = Omit<
	NavigationMenuRootChangeEventDetails<T>,
	"preventUnmountOnClose"
>;

/** The interaction that activates a trigger, in core's vocabulary. */
export type ActivationEventType = Extract<InteractionEventType, "click" | "mouseenter" | "keydown">;

/**
 * One trigger's decisions: whether its item is the open one, whether its interactions may open or
 * close the menu (disabled, touch hovers), the patient-click window after a hover opening, what a
 * press asks for, and the switch to its item when it is activated while another item is open.
 */
export class NavigationMenuTriggerStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => NavigationMenuTriggerStoreProps<T>;
	readonly #root: NavigationMenuStore<unknown, T>;

	// 2. Owned objects
	readonly #stickTimeout: Timeout;
	// A press keeps a hover-opened menu open until this window ends.
	#stickIfOpen = $state(true);
	#pointerType: PointerType = $state("");

	// 3. Public state. `$derived.by` because the inputs are assigned in the constructor.
	/** Whether the menu is open on this trigger's item. */
	readonly isActiveItem: boolean = $derived.by(() =>
		this.#root.isActiveItem(this.#props().itemValue),
	);
	/** Whether press and dismiss interactions act (with a Positioner, or while closed). */
	readonly interactionsEnabled: boolean = $derived.by(
		() =>
			(this.#root.popup.positionerElement != null || this.#root.value == null) &&
			!this.#props().disabled,
	);
	/** Whether hover interactions act (with a popup element to hover, or while closed). */
	readonly hoverInteractionsEnabled: boolean = $derived.by(
		() =>
			(this.#root.floatingElement != null || this.#root.value == null) && !this.#props().disabled,
	);
	/** Hovering opens after the rest delay, at once while another item's popup is mounted. */
	readonly restMs: number = $derived.by(() =>
		this.#root.popup.mounted && this.#root.popup.positionerElement ? 0 : this.#root.delay,
	);
	/** Whether the pointer travelling to the popup blocks pointer input around it (not touch). */
	readonly blocksPointerEvents: boolean = $derived.by(() => this.#pointerType !== "touch");
	/** NavigationMenu.Trigger's state. */
	readonly state: NavigationMenuTriggerState = $derived.by(() => ({
		open: this.isActiveItem,
		disabled: this.#props().disabled,
	}));

	/** Pure: reads no context. */
	constructor(
		props: () => NavigationMenuTriggerStoreProps<T>,
		deps: NavigationMenuTriggerStoreDeps<T>,
	) {
		this.#props = props;
		this.#root = deps.root;
		this.#stickTimeout = new Timeout(deps.root.popup.platform.scheduler);
	}

	/** The value of the item the trigger is in. */
	get itemValue(): unknown {
		return this.#props().itemValue;
	}

	/** The trigger element, once mounted. */
	get element(): T["element"] | null {
		return this.#props().element;
	}

	/** Whether the trigger ignores user interaction. */
	get disabled(): boolean {
		return this.#props().disabled;
	}

	/** The pointer that entered or pressed the trigger last. */
	get pointerType(): PointerType {
		return this.#pointerType;
	}

	/** Whether `key` on this trigger opens its content (a top-level trigger only). */
	opensOnKey(key: string, rtl: boolean): boolean {
		return !this.#root.popup.nested && isOpenKey(this.#root.orientation, key, rtl);
	}

	/**
	 * What a press on the trigger asks for, given whether its item was the open one when the press
	 * began: a closed menu opens; the open item's press closes it, unless it was opened by hovering
	 * less than the patient-click window ago.
	 */
	pressOpen(wasActiveItem: boolean): boolean {
		const root = this.#root;
		if (!root.popup.open || !wasActiveItem) {
			return true;
		}
		if (root.popup.openEvent !== undefined && this.#stickIfOpen) {
			return !isClickLikeEventType(root.popup.openEventType);
		}
		return false;
	}

	// 4. Intents
	/** A pointer entered or was pressed on the trigger. */
	setPointerType = (type: PointerType): void => {
		this.#pointerType = type;
	};

	/**
	 * An open change the trigger's interactions asked for: ignored while they are disabled, for a
	 * touch hover, and for a close of another item; a hover change starts the patient-click
	 * window. Returns whether the trigger passed it on as a value change.
	 */
	requestOpenChange = (
		open: boolean,
		details: EventDetails<T>,
		source: OpenChangeSource = {},
	): boolean => {
		const root = this.#root;
		const isHover = details.reason === REASONS.triggerHover;
		if (!this.interactionsEnabled || (this.#pointerType === "touch" && isHover)) {
			return false;
		}
		if (!open && root.value !== this.itemValue) {
			return false;
		}
		if (isHover) {
			this.#stickIfOpen = true;
			this.#stickTimeout.start(NAVIGATION_MENU_PATIENT_CLICK_THRESHOLD, () => {
				this.#stickIfOpen = false;
			});
		}
		if (open) {
			this.#ownHover();
			root.setValue(this.itemValue, details, source);
		} else {
			root.setValue(null, details, source);
			this.#pointerType = "";
		}
		return true;
	};

	/**
	 * The trigger was activated by entering, pressing or a key: records the direction from the
	 * previous trigger (`rects`, measured while the popup is mounted), forgets a non-press open
	 * event, and switches an open menu to this item. Returns whether it went on (a touch hover
	 * stops it).
	 */
	activate = (
		eventType: ActivationEventType,
		event: PlatformEvent<T, typeof REASONS.triggerPress>,
		rects: ActivationRects | undefined,
	): boolean => {
		const root = this.#root;
		if (root.popup.mounted && rects) {
			const direction = activationDirectionBetween(root.orientation, rects);
			if (direction) {
				root.setActivationDirection(direction);
			}
		}
		// A press-opened menu switched to by hovering closes when the pointer leaves again.
		if (eventType !== "click" && root.value != null) {
			root.popup.forgetOpenEvent();
		}
		if (this.#pointerType === "touch" && eventType !== "click") {
			return false;
		}
		// A key opening already set the value, with its own reason.
		if (root.value != null && eventType !== "keydown") {
			this.#ownHover();
			const reason = eventType === "mouseenter" ? REASONS.triggerHover : REASONS.triggerPress;
			root.setValue(
				this.itemValue,
				createChangeEventDetails<string, {}, T>(reason, event) as unknown as EventDetails<T>,
			);
		}
		return true;
	};

	/** Focus reached the trigger of the open item: its inline Viewport is reachable again. */
	focus = (): void => {
		if (this.isActiveItem) {
			this.#root.setViewportInert(false);
		}
	};

	// The popup's hover follows this trigger from the opening on, before any effect runs: whether
	// the pointer travelling to the popup blocks the input around it.
	#ownHover(): void {
		this.#root.popup.hover?.setBlockPointerEvents(this.blocksPointerEvents);
	}

	// 5. Lifetime
	/** Lifetime work: a close resets the patient-click window and the pointer type. Call once. */
	connect(): void {
		// A closed menu has no patient-click window, and forgets the pointer that opened it.
		watch(
			() => this.#root.popup.open,
			(open) => {
				if (!open) {
					this.#stickTimeout.clear();
					this.#pointerType = "";
				}
			},
		);
		// The window never outlives the trigger.
		$effect(() => () => this.#stickTimeout.clear());
	}
}
