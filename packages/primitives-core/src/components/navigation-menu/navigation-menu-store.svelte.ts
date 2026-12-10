import { SvelteMap } from "svelte/reactivity";

import {
	type Bound,
	bound,
	Controllable,
	Emitter,
	type PlatformTypes,
	REASONS,
	watch,
} from "../../foundation/kernel/index.js";
import type { OpenChangeSource } from "../../foundation/popup-base/index.js";
import {
	type PopupRequest,
	PopupStore,
	type PopupStoreDeps,
	type PopupStoreKind,
} from "../../foundation/popup/index.js";
import type { PositionerStore } from "../../foundation/position/index.js";
import { NAVIGATION_MENU_BEHAVIOR } from "./navigation-menu-behavior.js";
import {
	NAVIGATION_MENU_CLOSE_DELAY,
	NAVIGATION_MENU_OPEN_DELAY,
	returnsFocusAfter,
} from "./navigation-menu-rules.js";
import type { NavigationMenuTriggerStore } from "./navigation-menu-trigger-store.svelte.js";
import type {
	NavigationMenuActivationDirection,
	NavigationMenuArrowState,
	NavigationMenuBackdropState,
	NavigationMenuIconState,
	NavigationMenuListState,
	NavigationMenuOrientation,
	NavigationMenuPopupState,
	NavigationMenuPositionerState,
	NavigationMenuRootChangeEventDetails,
	NavigationMenuRootState,
} from "./navigation-menu-types.js";

/** The NavigationMenu.Root props the store reads. The `value` binding is one of the deps. */
export interface NavigationMenuStoreProps<Value, T extends PlatformTypes> {
	/** The `defaultValue` prop: the item first open. */
	readonly defaultValue: Value | null | undefined;
	/** Called when the open item changes; it may cancel the change. */
	readonly onValueChange:
		| ((value: Value | null, details: NavigationMenuRootChangeEventDetails<T>) => void)
		| undefined;
	/** Called once the popup's enter or exit animations finished. */
	readonly onOpenChangeComplete: ((open: boolean) => void) | undefined;
	/** How long the pointer rests on a trigger before its content opens. */
	readonly delay: number | undefined;
	/** How long the menu waits before closing once the pointer left. */
	readonly closeDelay: number | undefined;
	/** The axis the items are laid out along. */
	readonly orientation: NavigationMenuOrientation | undefined;
}

/** What a navigation menu is given once, from around its Root. */
export interface NavigationMenuStoreDeps<Value, T extends PlatformTypes> extends Omit<
	PopupStoreDeps<T>,
	"open" | "nested"
> {
	/** The `value` binding. */
	readonly value: Bound<Value | null | undefined>;
	/**
	 * The navigation menu this one is nested in (a Root inside another one's Content). Only such a
	 * menu is nested; one inside another kind of popup is a top-level menu.
	 */
	readonly parent: NavigationMenuStore<unknown, T> | null;
	/** The menu's node in the popup tree: popups inside its parts are its children. */
	readonly nodeId: string;
	/** The enclosing popup's node, if any. */
	readonly parentNodeId: string | null;
}

/** The menu unmounted after a close that returns focus: the platform focuses `trigger` if lost. */
export interface NavigationMenuReturnFocus<T extends PlatformTypes> {
	readonly trigger: T["element"];
	/** The platform moved focus to the trigger. */
	readonly focused: () => void;
}

/** The events a navigation menu emits for its platform. */
export type NavigationMenuEvents<T extends PlatformTypes> = {
	returnfocus: NavigationMenuReturnFocus<T>;
};

type Details<T extends PlatformTypes> = NavigationMenuRootChangeEventDetails<T>;
type EventDetails<T extends PlatformTypes> = Omit<Details<T>, "preventUnmountOnClose">;

const NAVIGATION_MENU_KIND: PopupStoreKind = {
	name: "NavigationMenu",
	behavior: NAVIGATION_MENU_BEHAVIOR,
};

/**
 * A navigation menu's state: the open item's `value` (open while non-nullish), the popup pipeline
 * every popup shares on top of it, the activation direction of a switch between items, and the
 * trigger whose interactions own the open popup. Interactions (hover, dismissal) ask through
 * `setOpen`; the trigger they belong to decides, and changes the value with {@link setValue}.
 */
export class NavigationMenuStore<Value = unknown, T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => NavigationMenuStoreProps<Value, T>;
	readonly #parent: NavigationMenuStore<unknown, T> | null;
	/** The menu's node in the popup tree: popups inside its parts are its children. */
	readonly treeNodeId: string;
	/** The enclosing popup's node, if any. */
	readonly parentNodeId: string | null;

	// 2. Owned objects
	/** The menu's popup, open while the value is non-nullish: its pipeline, hover and dismissal. */
	readonly popup: PopupStore<unknown, T, Details<T>, OpenChangeSource>;
	readonly #value: Controllable<Value | null>;
	readonly #proposal: { next: Value | null };
	readonly #menuTriggers: SvelteMap<string, NavigationMenuTriggerStore<T>>;
	/** The menu's own events: focus return after a close. */
	readonly menuEvents: Emitter<NavigationMenuEvents<T>> = new Emitter();

	#activationDirection: NavigationMenuActivationDirection = $state(null);
	// The trigger whose interactions own the open popup.
	#contextTriggerId: string | null = $state(null);
	#viewportInert = $state(false);
	#rootElement: T["element"] | null = $state.raw(null);
	#viewportElement: T["element"] | null = $state.raw(null);
	#viewportTargetElement: T["element"] | null = $state.raw(null);
	#currentContent: T["element"] | null = $state.raw(null);
	// Bookkeeping nothing renders: why the menu last closed, the trigger focus returns to and a
	// switch is measured from, and whether a value change runs the pipeline now.
	#closeReason: string | undefined = undefined;
	#prevTrigger: T["element"] | null = null;
	#committing = false;

	// 3. State. `$derived.by` because the inputs are assigned in the constructor.
	/** How long the pointer rests on a trigger before its content opens. */
	readonly delay: number = $derived.by(() => this.#props().delay ?? NAVIGATION_MENU_OPEN_DELAY);
	/** The axis the items are laid out along. */
	readonly orientation: NavigationMenuOrientation = $derived.by(
		() => this.#props().orientation ?? "horizontal",
	);
	/** NavigationMenu.Root's state. */
	readonly state: NavigationMenuRootState = $derived.by(() => ({
		open: this.popup.open,
		nested: this.popup.nested,
	}));
	/** NavigationMenu.List's state. */
	readonly listState: NavigationMenuListState = $derived.by(() => ({ open: this.popup.open }));
	/** NavigationMenu.Backdrop's state. */
	readonly backdropState: NavigationMenuBackdropState = $derived.by(() => ({
		open: this.popup.open,
		transitionStatus: this.popup.transitionStatus,
	}));
	/** The direction the open content was activated from, while open. */
	readonly activationDirection: NavigationMenuActivationDirection = $derived.by(() =>
		this.popup.open ? this.#activationDirection : null,
	);
	/** The element hover treats as the popup: the Positioner, else an inline Viewport. */
	readonly floatingElement: T["element"] | null = $derived.by(
		() => this.popup.positionerElement ?? this.#viewportElement,
	);
	/** Whether press and dismiss interactions act: with a Positioner, or while closed. */
	readonly interactionsEnabled: boolean = $derived.by(
		() => this.popup.positionerElement != null || this.value == null,
	);
	/** Whether Escape and outside presses close the menu: while a trigger owns the popup. */
	readonly dismissEnabled: boolean = $derived.by(
		() => this.interactionsEnabled && this.#contextTriggerId != null,
	);

	/** Pure: reads no context. `props` is called inside the deriveds, so each prop stays reactive. */
	constructor(
		props: () => NavigationMenuStoreProps<Value, T>,
		deps: NavigationMenuStoreDeps<Value, T>,
	) {
		const value = new Controllable<Value | null>({
			source: deps.value,
			default: () => props().defaultValue ?? null,
			name: "NavigationMenu",
			state: "value",
		});
		const proposal: { next: Value | null } = { next: null };
		const triggers = new SvelteMap<string, NavigationMenuTriggerStore<T>>();
		// While a change runs, the popup's open state holds its previous value: the value is written
		// from `onOpenChange`, before the change is announced and committed, which reads it.
		let held: boolean | undefined = $state();
		// The popup is open while the value is non-nullish; a change writes the proposed value from
		// `onOpenChange`, so `onValueChange` sees what `onOpenChange` would and may cancel it.
		this.popup = new PopupStore(
			() => ({
				defaultOpen: undefined,
				triggerId: idOfItem(triggers, value.current),
				defaultTriggerId: undefined,
				onOpenChange: (_open: boolean, details: Details<T>) => {
					const next = proposal.next;
					const current = value.current;
					held = current != null;
					value.set(next, details, next !== current ? props().onValueChange : undefined);
					if (details.isCanceled) {
						held = undefined;
					}
				},
				onOpenChangeComplete: props().onOpenChangeComplete,
			}),
			{
				...deps,
				nested: deps.parent !== null,
				// Writing the open state ends the hold: the change commits.
				open: bound(
					() => held ?? value.current != null,
					() => {
						held = undefined;
					},
				),
				kind: NAVIGATION_MENU_KIND,
				// The interactions' requests go to their trigger; a value change runs the pipeline.
				hooks: {
					open: (request) => this.#route(request),
					close: (request) => this.#route(request),
					unmounted: () => this.#unmounted(),
				},
				answers: {
					hoverPopupEnabled: () =>
						this.#contextTriggerId != null && (this.floatingElement != null || this.value == null),
					closeDelay: () => this.#props().closeDelay ?? NAVIGATION_MENU_CLOSE_DELAY,
					// The menu dismisses only while a trigger owns the popup.
					dismissProps: () => ({ enabled: this.dismissEnabled }),
				},
			},
		);
		this.#props = props;
		this.#parent = deps.parent;
		this.treeNodeId = deps.nodeId;
		this.parentNodeId = deps.parentNodeId;
		this.#value = value;
		this.#proposal = proposal;
		this.#menuTriggers = triggers;
	}

	/** The open item's value, `null` while closed. */
	get value(): Value | null {
		return this.#value.current;
	}

	/** The navigation menu this one is nested in. */
	get parent(): NavigationMenuStore<unknown, T> | null {
		return this.#parent;
	}

	/** The Root's element. */
	get rootElement(): T["element"] | null {
		return this.#rootElement;
	}

	/** The Viewport's element. */
	get viewportElement(): T["element"] | null {
		return this.#viewportElement;
	}

	/** The element contents move into without a Positioner (the Viewport's inner wrapper). */
	get viewportTargetElement(): T["element"] | null {
		return this.#viewportTargetElement;
	}

	/** Where contents move into: the Viewport's inner wrapper, else the Viewport. */
	get contentContainer(): T["element"] | null {
		return this.#viewportTargetElement ?? this.#viewportElement;
	}

	/** The open content's element, whose changes resize the popup. */
	get currentContent(): T["element"] | null {
		return this.#currentContent;
	}

	/** Whether an inline Viewport is inert after focus left it (no focus loop through it). */
	get viewportInert(): boolean {
		return this.#viewportInert;
	}

	/** The trigger a switch is measured from and focus returns to. */
	get previousTrigger(): T["element"] | null {
		return this.#prevTrigger;
	}

	/** Whether a trigger's interactions own the open popup. */
	get hasActiveContext(): boolean {
		return this.#contextTriggerId != null;
	}

	/** Whether the item with `itemValue` is the open one. */
	isActiveItem(itemValue: unknown): boolean {
		return this.popup.open && this.value === itemValue;
	}

	/** The Icon's state in the item with `itemValue`. */
	iconState(itemValue: unknown): NavigationMenuIconState {
		return { open: this.isActiveItem(itemValue) };
	}

	/** The Positioner's state, from its measured position; `instant` while it skips transitions. */
	positionerState(positioner: PositionerStore<T>, instant: boolean): NavigationMenuPositionerState {
		return {
			open: this.popup.open,
			side: positioner.side,
			align: positioner.align,
			anchorHidden: positioner.anchorHidden,
			instant,
		};
	}

	/** The Popup's state, from its Positioner's measured position. */
	popupState(positioner: PositionerStore<T>): NavigationMenuPopupState {
		return {
			open: this.popup.open,
			transitionStatus: this.popup.transitionStatus,
			side: positioner.side,
			align: positioner.align,
			anchorHidden: positioner.anchorHidden,
		};
	}

	/** The Arrow's state, from its Positioner's measured position. */
	arrowState(positioner: PositionerStore<T>): NavigationMenuArrowState {
		return {
			open: this.popup.open,
			side: positioner.side,
			align: positioner.align,
			uncentered: positioner.arrowUncentered,
		};
	}

	/** The registered trigger rendered as `element`, if any. */
	triggerFor(element: T["element"] | undefined): NavigationMenuTriggerStore<T> | undefined {
		if (!element) {
			return undefined;
		}
		for (const trigger of this.#menuTriggers.values()) {
			if (trigger.element === element) {
				return trigger;
			}
		}
		return undefined;
	}

	// 4. Intents
	/**
	 * Adds a trigger, and its element to the popup's triggers once it has one; returns the
	 * removal, which leaves a replacement under the same id alone.
	 */
	addTrigger = (id: string, trigger: NavigationMenuTriggerStore<T>): (() => void) => {
		const element = trigger.element;
		this.#menuTriggers.set(id, trigger);
		if (element) {
			this.popup.triggers.add(id, element);
		}
		return () => {
			if (this.#menuTriggers.get(id) === trigger) {
				this.#menuTriggers.delete(id);
			}
			if (element && this.popup.triggers.getById(id) === element) {
				this.popup.triggers.delete(id);
			}
		};
	};

	/**
	 * Opens the item `next`, or closes with `null`: `onValueChange` first when the value changes
	 * (it may cancel or call `preventUnmountOnClose()`), then the commit. A link press in a nested
	 * menu closes the menus around it too. `source` is what the platform knows of the change.
	 */
	setValue = (
		next: Value | null,
		details: EventDetails<T>,
		source: OpenChangeSource = {},
	): void => {
		if (next == null) {
			this.#closeReason = details.reason;
		}
		// A redundant close (a blur after an imperative close) calls nothing, so it can't opt out
		// again and must not discard the recorded opt-out.
		if (next != null || this.value != null) {
			const committing = this.#committing;
			this.#committing = true;
			this.#proposal.next = next;
			let accepted = false;
			try {
				accepted = this.popup.setOpen(next != null, details, source);
			} finally {
				this.#committing = committing;
			}
			if (!accepted) {
				return;
			}
		}
		if (next == null) {
			this.#activationDirection = null;
			this.#contextTriggerId = null;
		}
		if (this.#parent && next == null && details.reason === REASONS.linkPress) {
			this.#parent.setValue(null, details);
		}
	};

	/** Closes the menu (the Root's `close` action). */
	close = (details: EventDetails<T>): void => {
		this.setValue(null, details);
	};

	/**
	 * The active trigger's interactions own the popup: it anchors the popup and is where a later
	 * switch is measured from.
	 */
	claimContext = (id: string, element: T["element"] | null): void => {
		this.#contextTriggerId = id;
		this.popup.activeTrigger.set(id, element);
		if (element) {
			this.#prevTrigger = element;
		}
	};

	/** Records the direction a switch between items moved in. */
	setActivationDirection = (direction: NavigationMenuActivationDirection): void => {
		this.#activationDirection = direction;
	};

	/** Whether an inline Viewport is inert from now on. */
	setViewportInert = (inert: boolean): void => {
		this.#viewportInert = inert;
	};

	/** Sets the Root's element. */
	setRootElement = (element: T["element"] | null): void => {
		this.#rootElement = element;
	};

	/** Sets the Viewport's element. */
	setViewportElement = (element: T["element"] | null): void => {
		this.#viewportElement = element;
	};

	/** Sets the Viewport's inner wrapper, which contents move into without a Positioner. */
	setViewportTargetElement = (element: T["element"] | null): void => {
		this.#viewportTargetElement = element;
	};

	/** Sets the open content's element. */
	setCurrentContent = (element: T["element"] | null): void => {
		this.#currentContent = element;
	};

	// An interaction's request: an opening goes to its own trigger, a close to the one owning the
	// popup, which decides and changes the value. One the trigger turns down is still announced.
	#route(request: PopupRequest<Details<T>, OpenChangeSource>): boolean | void {
		if (this.#committing) {
			return;
		}
		const { next, details, source } = request;
		const trigger = (next ? this.triggerFor(details.trigger) : undefined) ?? this.#owner();
		if (!trigger?.requestOpenChange(next, details, source)) {
			this.popup.announce(next, details, source);
		}
		return false;
	}

	// The trigger owning the popup, else the one whose item is open.
	#owner(): NavigationMenuTriggerStore<T> | undefined {
		const id = this.#contextTriggerId;
		if (id != null) {
			return this.#menuTriggers.get(id);
		}
		for (const trigger of this.#menuTriggers.values()) {
			if (trigger.isActiveItem) {
				return trigger;
			}
		}
		return undefined;
	}

	// After the exit animations: returns focus unless the close came from leaving the menu.
	#unmounted(): void {
		const trigger = this.#prevTrigger;
		if (trigger && returnsFocusAfter(this.#closeReason)) {
			this.menuEvents.emit("returnfocus", {
				trigger,
				focused: () => {
					if (this.#prevTrigger === trigger) {
						this.#prevTrigger = null;
					}
				},
			});
		}
		this.#activationDirection = null;
		this.#contextTriggerId = null;
		this.#currentContent = null;
		this.#closeReason = undefined;
	}

	// 5. Lifetime
	/** Starts the store's effects. Call once, while the Root initialises. */
	connect(): void {
		this.popup.connect();
		this.#value.connect();
		// An inline Viewport that focus left is reachable again once the value changes.
		watch(
			() => this.value,
			() => {
				this.#viewportInert = false;
			},
		);
	}
}

// The id of the trigger in the item with `value`, read reactively.
function idOfItem<T extends PlatformTypes>(
	triggers: SvelteMap<string, NavigationMenuTriggerStore<T>>,
	value: unknown,
): string | undefined {
	if (value == null) {
		return undefined;
	}
	for (const [id, trigger] of triggers) {
		if (trigger.itemValue === value) {
			return id;
		}
	}
	return undefined;
}
