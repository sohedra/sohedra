// The types every popup shares: what its store is built from, what an open change carries in and
// out, what a kind adds to the pipeline, what a trigger forwards, part states and its events.

import type {
	PressType,
	DismissalProps,
	DismissBubbles,
	DismissPopupView,
	Dismissal,
} from "../dismiss/index.js";
import type { FocusPopupView } from "../focus/index.js";
import type { HoverBehavior, HoverPopupView } from "../hover/index.js";
import type {
	Bound,
	ChangeEventDetails,
	Platform,
	PlatformEvent,
	PlatformTypes,
	REASONS,
	Scheduler,
	AnyPlatformEvent,
	InteractionEventType,
	Controllable,
	ClaimedValue,
	OpenChangeDetails,
} from "../kernel/index.js";
import type { OpenChangeFacts, PopupTree } from "../popup-base/index.js";
import type {
	Side,
	PositionPlacement,
	PositionPopupView,
	PositionerStore,
} from "../position/index.js";
import type { ActiveTrigger } from "./popup-active-trigger.svelte.js";
import type { HANDLE_ATTACH } from "./popup-handle.svelte.js";
import type { PopupOpenRecord } from "./popup-open-record.svelte.js";
import type { PopupTriggerMap } from "./popup-trigger-map.js";

/** Change details every popup's `onOpenChange` receives (`preventUnmountOnClose` included). */
export type PopupChangeEventDetails<
	T extends PlatformTypes,
	Reason extends string = string,
> = ChangeEventDetails<Reason, { preventUnmountOnClose: () => void }, T>;

/** The popup Root props every popup store reads. The `open` binding is one of the deps. */
export interface PopupStoreProps<Details> {
	/** The `defaultOpen` prop: whether the popup is first open. */
	readonly defaultOpen: boolean | undefined;
	/** The controlled id of the trigger the popup belongs to. */
	readonly triggerId: string | null | undefined;
	/** The `defaultTriggerId` prop: the trigger the popup first belongs to. */
	readonly defaultTriggerId: string | null | undefined;
	/** Called when the popup is about to open or close; it may cancel the change. */
	readonly onOpenChange: ((open: boolean, details: Details) => void) | undefined;
	/** Called once the popup's enter or exit animations finished. */
	readonly onOpenChangeComplete: ((open: boolean) => void) | undefined;
}

/** What a popup store is given once, from around its Root. */
export interface PopupStoreDeps<T extends PlatformTypes = PlatformTypes> {
	/** The `open` binding. */
	readonly open: Bound<boolean | undefined>;
	/** The popup element's generated id. */
	readonly defaultPopupId: string;
	/** The tree of nested popups, shared with ancestors. */
	readonly tree: PopupTree<T> | null;
	/** Whether the popup is nested in another popup. */
	readonly nested: boolean;
	/** The platform the popup runs on; its helpers and child stores use it too. */
	readonly platform: Platform<T>;
	/** An inert store for a handle without a Root: it never opens. */
	readonly detached?: boolean | undefined;
	/** The platform's event for a change a handle asks for: a handle call runs no platform code. */
	readonly imperativeEvent?: (() => unknown) | undefined;
	/** The platform's event for a change no native event caused (a trigger unmounting). */
	readonly changeEvent?: (() => PlatformEvent<T, typeof REASONS.none>) | undefined;
	/** Whether a popup open on the first render still animates in (a menu's). @default false */
	readonly animateInitialOpen?: boolean | undefined;
}

/**
 * The details an open change is asked with: the kind's own, or those a shared interaction makes
 * with one of core's reasons (a dismissal, a handle, a list's navigation).
 */
export type PopupRequestDetails<Details, T extends PlatformTypes> =
	| Omit<Details, "preventUnmountOnClose">
	| ChangeEventDetails<(typeof REASONS)[keyof typeof REASONS], {}, T>;

/** One request to open or close a popup. */
export interface PopupRequest<Details, Source extends OpenChangeFacts = OpenChangeFacts> {
	readonly next: boolean;
	/**
	 * The change details `onOpenChange` receives. A close that names no `trigger` names the one the
	 * popup is open from, after the kind's `close` hook.
	 */
	readonly details: Details;
	/** What the platform knows about the change. */
	readonly source: Source;
}

/**
 * What a kind of popup adds to the shared open pipeline. A store passes hooks in place of
 * writing its own `setOpen`; every rule is optional.
 */
export interface PopupHooks<Details, Source extends OpenChangeFacts = OpenChangeFacts> {
	/**
	 * Before an opening, which it may adjust (its details). Returns `false` to refuse it: the kind
	 * does what it does instead.
	 */
	open?(request: PopupRequest<Details, Source>): boolean | void;
	/**
	 * Before a close, which it may adjust (its details). Returns `false` to refuse it: the kind
	 * does what it does instead. A close while the popup is closed and requested closed never
	 * reaches it.
	 */
	close?(request: PopupRequest<Details, Source>): boolean | void;
	/** After an accepted opening. */
	opened?(request: PopupRequest<Details, Source>): void;
	/** After an accepted close. */
	closed?(request: PopupRequest<Details, Source>): void;
	/**
	 * `open` turned true or false, by a request or from outside (a bound `open`). Runs in an
	 * effect, after the update.
	 */
	openChanged?(open: boolean): void;
	/** The popup unmounted: the opening is over, so the kind forgets what it kept of it. */
	unmounted?(): void;
	/**
	 * Closes the popup because its active trigger unmounted, and returns whether it closed. Asked
	 * only when the kind's behaviour row says `lostTrigger: "close"`; absent, the popup closes with
	 * no event (`none`).
	 */
	lostTrigger?(): boolean;
}

/** What a kind of popup gives the popup store it owns, beside its Root's deps. */
export interface PopupKindDeps<Details, Source extends OpenChangeFacts, Data> {
	/** The kind's name and behaviour row. */
	readonly kind: PopupStoreKind;
	/** What the kind adds to the open pipeline. */
	readonly hooks?: PopupHooks<Details, Source> | undefined;
	/** The kind's live answers. */
	readonly answers?: PopupAnswers | undefined;
	/** The popup's node in the tree from the start, for a kind that joins it from its Root (a dialog). */
	readonly fixedNodeId?: string | undefined;
	/** Takes what the owning trigger forwards beside the payload, which the popup keeps. */
	readonly applyTriggerData?: ((data: Data) => void) | undefined;
}

/** What a trigger forwards to the popup while it owns it. */
export interface PopupTriggerData<Payload> {
	readonly payload: Payload | undefined;
}

/**
 * A step of an open popup's move to another trigger: it began, its transitions finished, or the
 * popup closed.
 */
export type TriggerChangeStep = "began" | "finished" | "closed";

/** A popup Portal part's state: it has no fields. */
export interface PopupPortalState {}

/** A popup trigger part's state. */
export interface PopupTriggerState {
	/** Whether the trigger is currently disabled. */
	disabled: boolean;
	/** Whether the popup is currently open and was opened by this trigger. */
	open: boolean;
}

export interface PopupBehavior {
	/**
	 * How a press outside the popup dismisses it, for mouse and for touch input: `intentional`
	 * waits for the click, `sloppy` dismisses when the press starts.
	 */
	readonly outsidePress: PressType | { readonly mouse: PressType; readonly touch: PressType };
	/**
	 * Where focus goes when the element holding it inside the popup goes away: to the popup
	 * itself (`popup`), or back to the last tabbable element inside it (`true`). Absent for a popup
	 * that manages no focus.
	 */
	readonly restoreFocus?: true | "popup" | undefined;
	/**
	 * Where focus goes when the popup opens and its part gives no `initialFocus`: to the popup
	 * itself (`popup`), or to the popup itself only when a touch opened it, so the virtual keyboard
	 * stays closed (`popup-on-touch`). Absent, to its first tabbable element.
	 */
	readonly initialFocus?: "popup" | "popup-on-touch" | undefined;
	/**
	 * How hovering a trigger opens the popup. Absent for a popup hover never opens: its store
	 * builds no hover state.
	 */
	readonly hover?: HoverBehavior | undefined;
	/**
	 * The instant type an accepted open change sets: `hover` follows `hoverOpenInstantType`, for a
	 * popup its triggers open by hovering or focusing them; `press` follows `pressOpenInstantType`,
	 * for a popup that opens on press. Absent, the kind sets its own.
	 */
	readonly instantType?: "hover" | "press" | undefined;
	/** The side of the anchor the popup is placed on by default. Absent for a popup with no anchor. */
	readonly side?: Side | undefined;
	/**
	 * The defaults of the kind's Positioner where they differ from every popup's, for the user's
	 * `align`, `collisionAvoidance` and `positionMethod` props. Absent, the shared defaults.
	 */
	readonly placement?: PositionPlacement | undefined;
	/** What the Positioner does while the popup is closed (closing, or kept mounted). Absent, neither. */
	readonly positioner?:
		| {
				/** Whether it is `inert`, so a closing popup takes no focus. */
				readonly inertWhileClosed?: true | undefined;
				/** Whether it lets pointer input through, so it doesn't block the page. */
				readonly passesPointerWhileClosed?: true | undefined;
		  }
		| undefined;
	/**
	 * Which interactions a trigger of the kind wires beside its press, for a platform's shared
	 * trigger wiring: hover comes from {@link hover}; these are the others. Absent means none.
	 */
	readonly trigger?:
		| {
				/** Whether the trigger records how the popup was opened (a pointer type, or the keyboard). */
				readonly recordsOpenMethod?: true | undefined;
				/** Whether the trigger renders the focus guards that carry Tab into a portalled popup. */
				readonly focusGuards?: true | undefined;
				/** Whether keyboard focus on the trigger opens the popup. */
				readonly opensOnFocus?: true | undefined;
				/** Whether a press on the trigger may close the popup; its store's dismissal says when. */
				readonly closesOnPress?: true | undefined;
				/** Whether a press on the trigger opens the popup: the focus manager tells such triggers apart. */
				readonly opensOnPress?: true | undefined;
		  }
		| undefined;
	/**
	 * What an open popup does when its active trigger unmounts: closes (the store's `lostTrigger`
	 * hook says with which details). Absent, the popup keeps the trigger's place.
	 */
	readonly lostTrigger?: "close" | undefined;
	/**
	 * What a close that names no element (Escape, an outside press) reports as its trigger: none
	 * (`none`). Absent, the trigger the popup is open from, while it is still registered.
	 */
	readonly closeTrigger?: "none" | undefined;
	/**
	 * What an accepted opening that no trigger owns does with the payload the last trigger
	 * forwarded: drops it. Absent, keeps it.
	 */
	readonly payloadWithoutTrigger?: "drop" | undefined;
	/**
	 * What the popup does with the input that opened it once it closes: keeps it, for parts that
	 * render it through the exit and after (`kept`). Absent, forgets it.
	 */
	readonly openMethod?: "kept" | undefined;
	/**
	 * Which element is placed on the page: the popup itself (`popup`), for a popup with no
	 * Positioner (a dialog), whose element stands for the Positioner's. Absent, its Positioner.
	 */
	readonly placedBy?: "popup" | undefined;
}

/** What a kind of popup fixes about its store. */
export interface PopupStoreKind {
	/** The component name in warnings, e.g. `Popover`. */
	readonly name: string;
	/** The kind's row of the behaviour table. */
	readonly behavior: PopupBehavior;
}

/**
 * The answers of a kind of popup that follow its live state. `PopupStore` caches each one without
 * arguments, so it is asked again when its inputs change; `dismissProps` is asked at each dismissal
 * and the others with each call. A missing one is the kind's behaviour row's.
 */
export interface PopupAnswers {
	/** Whether the Popup's focus management is off now. */
	readonly focusManagerDisabled?: (() => boolean) | undefined;
	/** Whether the Popup traps focus now. */
	readonly focusManagerModal?: (() => boolean) | undefined;
	/** Whether focus leaving the popup closes it now. */
	readonly closeOnFocusOut?: (() => boolean) | undefined;
	/** Whether the page scroll is locked now. */
	readonly anchoredScrollLockEnabled?: (() => boolean) | undefined;
	/** Whether a hovered popup stays open now. */
	readonly hoverPopupEnabled?: (() => boolean) | undefined;
	/** Whether the Positioner lets pointer input through now. */
	readonly positionerIgnoresPointer?: (() => boolean) | undefined;
	/** How long a hover close waits once the pointer leaves the popup. */
	readonly closeDelay?: (() => number) | undefined;
	/** The dismissal's answers, over the row's press type. */
	readonly dismissProps?: (() => DismissalProps) | undefined;
	/**
	 * Whether Escape and outside presses inside the popup also reach its ancestors now (a
	 * submenu's `closeParentOnEsc`). The row's: Escape stops, outside presses bubble.
	 */
	readonly dismissBubbles?: (() => DismissBubbles) | undefined;
	/** Whether an enabled trigger with `openOnHover` opens the popup on hover now. */
	readonly triggerHoverEnabled?: ((openOnHover: boolean) => boolean) | undefined;
	/** Whether the trigger with `triggerId` renders the focus guards now. */
	readonly hasTriggerFocusGuards?: ((triggerId: string | undefined) => boolean) | undefined;
	/**
	 * Whether the popup is hidden now whatever its open state (a disabled tooltip): it unmounts, and
	 * shows again once this turns false while it is still open.
	 */
	readonly disabled?: (() => boolean) | undefined;
}

/** The Close parts rendered inside a popup. */
export interface ClosePartCount {
	readonly count: number;
	/** Registers a Close part; returns its unregistration. */
	register(): () => void;
}

/** What a handle needs from a Root's store: its popup's triggers, state and imperative change. */
export interface HandleAttachableStore {
	readonly popup: {
		readonly triggers: PopupTriggerMap;
		readonly open: boolean;
		/** The popup's platform: an attached Root's, or the inert one of a detached store. */
		readonly platform: Pick<Platform, "scheduler">;
		/** The platform's event for a change a handle asks for. */
		readonly imperativeEvent: () => unknown;
		/**
		 * Opens or closes imperatively. `event` is the platform's event for a change with no native
		 * one; `trigger` is the element to associate, if any.
		 */
		openImperatively(
			open: boolean,
			event: unknown,
			trigger: object | undefined,
			triggerId?: string,
		): void;
	};
}

/** A handle as a Root's store attaches to it. */
export interface AttachableHandle {
	[HANDLE_ATTACH](store: never): () => void;
}

/** What a handle is given once. */
export interface PopupHandleDeps<Store> {
	/** The inert store detached triggers read while no Root is attached. */
	readonly fallback: Store;
	/** The component name in warnings, e.g. `Popover`. */
	readonly name: string;
	/** Whether opening by an unregistered trigger id throws (an anchored popup needs one). */
	readonly throwOnMissingTrigger?: boolean | undefined;
}

export interface Attachment<Store> {
	readonly store: Store;
}

/** How a popup closes when its active trigger unmounts while open. */
export interface LostTriggerClose {
	/** The popup's clock: the close waits for the current work. */
	readonly scheduler: Scheduler;
	/** Closes the popup; returns whether the close went through. */
	readonly close: () => boolean;
}

/** What the active-trigger bookkeeping reads: its popup's open state and the Root's props. */
export interface ActiveTriggerProps {
	/** Whether the popup is open. */
	readonly open: boolean;
	/** Whether the popup is mounted. */
	readonly mounted: boolean;
	/** The controlled `triggerId` prop. */
	readonly triggerId: string | null | undefined;
	/** The `defaultTriggerId` prop: the trigger the popup first belongs to. */
	readonly defaultTriggerId: string | null | undefined;
}

/** What the active-trigger bookkeeping is given once. */
export interface ActiveTriggerDeps<T extends PlatformTypes = PlatformTypes> {
	/** The popup's registered triggers. */
	readonly triggers: PopupTriggerMap<T>;
	/** Tells the popup each step of a move to another trigger, which sets its instant type. */
	readonly reportTriggerChange: (step: TriggerChangeStep) => void;
	/** How the popup closes when its active trigger unmounts while open; none keeps it open. */
	readonly lost?: LostTriggerClose | undefined;
}

/** What a popup's open record is given once. */
export interface PopupOpenRecordDeps {
	/** The open value the popup starts with, which its store has heard of. */
	readonly heardOpen: boolean;
	/** Whether a close keeps the open method (`"kept"`), from the kind's row. */
	readonly openMethod: PopupBehavior["openMethod"];
	/** How the kind's instant type follows its changes (`"hover"`), from the kind's row. */
	readonly instantType: PopupBehavior["instantType"];
}

/** An open change `onOpenChange` accepted, as the record keeps it. */
export interface PopupAcceptedChange {
	/** The value the change proposed. */
	readonly open: boolean;
	/** The change's reason. */
	readonly reason: string;
	/** Whether the close asked to wait for `unmount()` (`preventUnmountOnClose`). */
	readonly preventUnmount: boolean;
}

/** An accepted open change as it reaches the popup's interactions, for its open event. */
export interface PopupAnnouncedChange<T extends PlatformTypes = PlatformTypes> {
	/** The value the change proposed. */
	readonly open: boolean;
	/** Whether the popup was open before the change. */
	readonly wasOpen: boolean;
	/** Whether the change names another trigger than the active one. */
	readonly triggerChanged: boolean;
	/** The platform's event of the change. */
	readonly event: AnyPlatformEvent<T>;
	/** The event's type, in core's words. */
	readonly eventType: InteractionEventType | undefined;
}

/** The Root props a popup's open pipeline reads. */
export interface PopupOpenPipelineProps<Details> {
	/** Called when the popup is about to open or close; it may cancel the change. */
	readonly onOpenChange: ((open: boolean, details: Details) => void) | undefined;
}

/** What a popup's open pipeline is given once: the popup's open value and record, and its steps. */
export interface PopupOpenPipelineDeps<
	Details,
	Source extends OpenChangeFacts,
	T extends PlatformTypes,
> {
	/** The popup's open value, which an accepted change writes. */
	readonly open: Controllable<boolean>;
	/** What the popup knows about its opening, told each step. */
	readonly record: PopupOpenRecord<T>;
	/** What the popup's kind adds to the pipeline. */
	readonly hooks: PopupHooks<Details, Source>;
	/** A close requested while closed was dropped: what it would have stopped (a hover open) stops. */
	readonly dropped: () => void;
	/** The trigger a close that names none reports, if any. */
	readonly closeTrigger: () => PopupChangeEventDetails<T>["trigger"];
	/** Tells the popup's interactions of an accepted change, before its commit. */
	readonly announce: (
		open: boolean,
		details: PopupChangeEventDetails<T>,
		source: OpenChangeFacts,
	) => void;
	/** Commits what an accepted change brings beside its open value: its trigger, instant type and payload. */
	readonly commit: (request: PopupRequest<Details, Source>) => void;
	/** Unmounts the popup, once a change that was running when it was asked for has ended. */
	readonly unmount: () => void;
}

/**
 * Everything a popup's interactions and wirings read of a popup, and what they ask of it. The
 * names are a popup store's own, so a part hands its store over as it is; the kind's answers
 * (the focus manager's, hover's, the scroll lock's) are the store's live answers for its kind.
 */
export interface PopupView<T extends PlatformTypes = PlatformTypes>
	extends DismissPopupView<T>, FocusPopupView<T>, HoverPopupView<T>, PositionPopupView<T> {
	// Members two views read differently, at their full type
	/** The kind's row of the behaviour table: which interactions its parts wire. */
	readonly behavior: PopupBehavior;
	/** The popup's dismissal: the decisions, and the press being followed. */
	readonly dismiss: Dismissal<T>;
	/** Which registered trigger the popup belongs to. */
	readonly activeTrigger: ActiveTrigger<T>;
	/** The popup's registered triggers. */
	readonly triggers: PopupTriggerMap<T>;

	// Open state
	/** Whether a closed popup is waiting for its exit animations before unmounting. */
	readonly awaitingUnmount: boolean;
	/** Why the popup last opened or closed. */
	readonly openChangeReason: string | null;
	/** The popup element's id, claimed while the element is in the document. */
	readonly popupIdClaim: ClaimedValue<string>;

	// The kind's answers
	/** Whether the focus manager is off now. */
	readonly focusManagerDisabled: boolean;
	/** Whether the popup traps focus now. */
	readonly focusManagerModal: boolean;
	/** Whether focus leaving the popup closes it now. */
	readonly closeOnFocusOut: boolean;
	/** Whether the trigger with `triggerId` renders the focus guards now. */
	hasTriggerFocusGuards(triggerId: string | undefined): boolean;
	/** The initial focus: the part's prop when given, else the kind's default. */
	resolveInitialFocus<Target>(initialFocus: Target | undefined): unknown;

	/** Whether the trigger with `triggerId` opened the popup: its `aria-expanded`. */
	isOpenedBy(triggerId: string | undefined): boolean;
	/** Calls `listener` with each open change; returns the removal. */
	followOpenChanges(listener: (details: OpenChangeDetails<T>) => void): () => void;

	// Intents
	/** Blocks pointer input outside a hover-opened popup, or frees it. */
	setPointerBlock(block: boolean): void;
	/** Frees the pointer input a hover block holds. */
	clearPointerBlock(): void;
	/** Makes `value` the popup's mounted Positioner until the returned release. */
	claimPositioner(token: object, value: PositionerStore<T>): () => void;
	setPopupElement(element: T["element"] | null): void;
	/** Reports a finished opening. */
	completeOpen(): void;
	/** Ends the closing phase. */
	unmount(): void;
	/** Registers a trigger element under `id` with its data; returns the unregistration. */
	registerTrigger(id: string, element: T["element"], data: PopupTriggerData<unknown>): () => void;
	/** While the trigger `id` owns the mounted popup, its element and data are the popup's. */
	forwardTriggerData(
		id: string,
		element: T["element"] | null,
		data: PopupTriggerData<unknown>,
	): void;
	/** The trigger reads this popup until the returned leave. */
	joinTrigger(): () => void;
}

/** What a popup's Portal reads of its part. */
export interface PopupPortalStoreProps {
	/** Whether the portal keeps the popup mounted while it is closed (`keepMounted`). */
	readonly keepMounted: boolean;
}

/** What a popup's Portal is given once. */
export interface PopupPortalStoreDeps<T extends PlatformTypes = PlatformTypes> {
	/** The popup the Portal holds. */
	readonly popup: Pick<PopupView<T>, "mounted">;
}

/** What a trigger's registration reads, from the options function. */
export interface TriggerRegistrationOptions<T extends PlatformTypes, Data> {
	/** The popup the trigger reads now: a handle's store changes when a Root attaches. */
	readonly popup: PopupView<T>;
	/** The trigger's id, under which it registers. */
	readonly id: string;
	/** The trigger element, once attached. */
	readonly element: T["element"] | null;
	/** What the trigger forwards to the popup while it owns it (its payload and options). */
	readonly data: Data;
}

/** What a popup trigger's state reads of its part. */
export interface PopupTriggerStoreProps<T extends PlatformTypes = PlatformTypes> {
	/** The popup the trigger reads now: a handle's store changes when a Root attaches. */
	readonly popup: Pick<PopupView<T>, "activeTrigger" | "openChangeReason">;
	/** The trigger's id. */
	readonly id: string;
	/** The trigger's `disabled` prop. */
	readonly disabled: boolean;
}
