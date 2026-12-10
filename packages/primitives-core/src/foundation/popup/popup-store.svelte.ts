import { untrack } from "svelte";

import {
	type DismissChangeDetails,
	DismissInteraction,
	type DismissInteractionProps,
	normalizeBubbles,
} from "../dismiss/index.js";
import { TriggerFocusGuards } from "../focus/index.js";
import { HoverInteraction } from "../hover/index.js";
import {
	type AnyPlatformEvent,
	callUser,
	Controllable,
	createChangeEventDetails,
	Emitter,
	type InteractionEventType,
	ClaimedValue,
	type Platform,
	type PlatformEvent,
	type PlatformTypes,
	REASONS,
	watch,
	type InstantType,
	type InteractionType,
	type OpenChangeDetails,
} from "../kernel/index.js";
import type {
	BubbleAnswers,
	PopupNode,
	PopupTree,
	OpenChangeSource,
	PopupEvents,
} from "../popup-base/index.js";
import type { PositionerStore } from "../position/index.js";
import { Presence, type TransitionStatus } from "../presence/index.js";
import { ActiveTriggerStore } from "./popup-active-trigger-store.svelte.js";
import { createRowAnswers, type PopupAnswers, type PopupBehavior } from "./popup-behavior.js";
import { PopupOpenPipeline } from "./popup-open-pipeline.js";
import { PopupOpenRecord } from "./popup-open-record.svelte.js";
import {
	awaitsUnmount,
	closesUnheard,
	dropsPayload,
	hoverOpenInstantType,
	pressOpenInstantType,
	namesOtherTrigger,
	opensPopupFirst,
	openValuesToFollow,
	visibleInstantType,
} from "./popup-rules.js";
import { PopupTriggerMap } from "./popup-trigger-map.js";
import type {
	PopupChangeEventDetails,
	PopupHooks,
	PopupKindDeps,
	PopupRequestDetails,
	PopupStoreDeps,
	PopupStoreProps,
	PopupTriggerData,
} from "./popup-types.js";

/**
 * What every popup's parts and interactions share: the open state and its one pipeline
 * (`PopupOpenPipeline`), the presence, the triggers and their payload, the elements and the tree
 * node. A kind's store owns one, built with the kind's hooks and answers; the platform calls
 * {@link completeOpen} and {@link unmount}.
 */
export class PopupStore<
	Payload = unknown,
	T extends PlatformTypes = PlatformTypes,
	Details extends PopupChangeEventDetails<T> = PopupChangeEventDetails<T>,
	Source extends OpenChangeSource = OpenChangeSource,
	Data extends PopupTriggerData<Payload> = PopupTriggerData<Payload>,
> {
	// 1. Inputs
	/** The kind's hooks for the open pipeline. */
	readonly #hooks: PopupHooks<Details, Source>;
	/** The kind's live answers over its row's, asked by the cached answers below. */
	readonly #answers: PopupAnswers & ReturnType<typeof createRowAnswers>;
	readonly #applyKindData: ((data: Data) => void) | undefined;
	readonly #props: () => PopupStoreProps<Details>;
	readonly #detached: boolean;
	readonly #changeEvent: () => PlatformEvent<T, typeof REASONS.none> | undefined;

	/** The component name in warnings, e.g. `Popover`. */
	readonly name: string;
	/** The kind's row of the behaviour table: which interactions its parts wire. */
	readonly behavior: PopupBehavior;
	/** The popup element's generated id. */
	readonly defaultPopupId: string;
	/** Whether the popup is nested in another popup. */
	readonly nested: boolean;
	/** The platform the popup runs on; its helpers and child stores use it too. */
	readonly platform: Platform<T>;
	/** The platform's event for a change a handle asks for: a handle call runs no platform code. */
	readonly imperativeEvent: () => unknown;

	// 2. Owned objects
	readonly #open: Controllable<boolean>;
	/** What the popup knows about its current or last opening. */
	readonly #record: PopupOpenRecord<T>;
	/** Runs every open change through its steps. */
	readonly #pipeline: PopupOpenPipeline<Details, Source, T>;
	/** Whether the popup is mounted and where its transition is. */
	readonly presence: Presence;
	/** The popup's registered triggers. */
	readonly triggers: PopupTriggerMap<T> = new PopupTriggerMap<T>();
	/** Which registered trigger the popup belongs to. */
	readonly activeTrigger: ActiveTriggerStore<T>;
	/** The popup's own events: open changes, which its interactions follow. */
	readonly events: Emitter<PopupEvents<T>> = new Emitter<PopupEvents<T>>();
	/**
	 * The hover state the trigger and popup hover interactions share, for a kind whose behaviour
	 * row has `hover`; `null` for one hover never opens.
	 */
	readonly hover: HoverInteraction<T> | null;
	/**
	 * The popup's dismissal: Escape, a press on a trigger and presses outside. The platform calls
	 * it with what happened; {@link dismissProps} are the kind's answers.
	 */
	readonly dismiss: DismissInteraction<T>;
	/** The Tab bridge between the active trigger and the portalled popup, if the row has guards. */
	readonly guards: TriggerFocusGuards<T> | undefined;
	/** The mounted Positioner's measured state (for the safe polygon's side). */
	readonly positionerClaim: ClaimedValue<PositionerStore<T>> = new ClaimedValue<
		PositionerStore<T>
	>();
	/** The popup element's id: the Popup part's (it may be the user's), else `defaultPopupId`. */
	readonly popupIdClaim: ClaimedValue<string> = new ClaimedValue<string>();

	#popupElement: T["element"] | null = $state.raw(null);
	#positionerElement: T["element"] | null = $state.raw(null);
	#payload: Payload | undefined = $state.raw();

	/** The popup's node in the popup tree. Set when its Positioner joins the tree. */
	#nodeId: string | undefined = undefined;
	// Bookkeeping nothing renders: the open session whose finished opening was reported.
	#completedSession: object | null = null;
	/** The tree the popup's node is in, and the node while it is joined. */
	#tree: PopupTree<T> | null = $state.raw(null);
	#node: {
		readonly id: string;
		parentId: string | null;
		context: PopupNode<T>["context"];
	} | null = null;

	// 3. State. Getters forward the owned objects' fields; the rest are `$derived.by`, because the
	// owned objects are built in the constructor, after these initialisers.
	/** Whether the popup is mounted: while open, and while its exit runs. */
	get mounted(): boolean {
		return this.presence.mounted;
	}
	/** Where the popup's enter or exit transition is. */
	get transitionStatus(): TransitionStatus {
		return this.presence.transitionStatus;
	}
	/** The id of the trigger the popup belongs to: the controlled `triggerId`, else its own. */
	get activeTriggerId(): string | null {
		return this.activeTrigger.id;
	}
	/** The active trigger element, while the popup is mounted. */
	get activeTriggerElement(): T["element"] | null {
		return this.activeTrigger.element;
	}
	/**
	 * The element the popup is anchored to and returns focus to: the active trigger, or the last
	 * one while unmounted.
	 */
	get anchorElement(): T["element"] | null {
		return this.activeTrigger.anchor;
	}
	/** Why the popup skips its transitions (`data-instant`). */
	readonly instantType: InstantType = $derived.by(() =>
		visibleInstantType(this.#record.instant, this.open, this.#record.heardOpen, {
			keepsOnOutsideClose: this.behavior.instantType === "hover",
		}),
	);
	/** Whether the popup shows: while open, unless the kind's `disabled` answer hides it. */
	readonly #shown: boolean = $derived.by(() => this.open && !this.#answers.disabled());
	/** Whether a closed popup is waiting for its exit animations before unmounting. */
	readonly awaitingUnmount: boolean = $derived.by(() =>
		awaitsUnmount(this.#shown, this.presence.mounted, this.#record.preventsUnmount),
	);
	/** The popup element's id: the one its part claims, else the generated one. */
	readonly popupId: string | undefined = $derived.by(
		() => this.popupIdClaim.current ?? (this.defaultPopupId || undefined),
	);

	// The kind's answers its wiring reads: the kind's live answer, else the row's, each cached.
	/** Whether the Popup's focus management is off: for a kind that manages none, and unmounted. */
	readonly focusManagerDisabled: boolean = $derived.by(() => this.#answers.focusManagerDisabled());
	/** Whether the Popup traps focus: never, unless the kind says. */
	readonly focusManagerModal: boolean = $derived.by(() => this.#answers.focusManagerModal());
	/** Whether focus leaving the popup closes it: always, unless the kind says. */
	readonly closeOnFocusOut: boolean = $derived.by(() => this.#answers.closeOnFocusOut());
	/** Whether the page scroll is locked: never, unless the kind says. */
	readonly anchoredScrollLockEnabled: boolean = $derived.by(() =>
		this.#answers.anchoredScrollLockEnabled(),
	);
	/** Whether a hovered popup stays open: for a kind hover opens. */
	readonly hoverPopupEnabled: boolean = $derived.by(() => this.#answers.hoverPopupEnabled());
	/** Whether the Positioner lets pointer input through: while closed, if the row says so. */
	readonly positionerIgnoresPointer: boolean = $derived.by(() =>
		this.#answers.positionerIgnoresPointer(),
	);
	/** How long a hover close waits once the pointer leaves the popup: none, unless the kind says. */
	readonly closeDelay: number = $derived.by(() => this.#answers.closeDelay());
	/** Whether Escape and outside presses inside the popup also reach its ancestors. */
	readonly dismissBubbles: BubbleAnswers = $derived.by(() =>
		normalizeBubbles(this.#answers.dismissBubbles()),
	);

	/** Pure: reads no context. `props` is called inside the deriveds, so each prop stays reactive. */
	constructor(
		props: () => PopupStoreProps<Details>,
		deps: PopupStoreDeps<T> & PopupKindDeps<Details, Source, Data>,
	) {
		const { kind, platform } = deps;
		this.#hooks = deps.hooks ?? {};
		this.#answers = {
			...createRowAnswers(kind.behavior, this),
			...deps.answers,
		};
		this.#applyKindData = deps.applyTriggerData;
		this.#nodeId = deps.fixedNodeId;
		this.#props = props;
		this.#detached = deps.detached ?? false;
		this.imperativeEvent = deps.imperativeEvent ?? (() => undefined);
		this.#changeEvent = deps.changeEvent ?? (() => undefined);
		this.name = kind.name;
		this.behavior = kind.behavior;
		this.defaultPopupId = deps.defaultPopupId;
		this.#tree = deps.tree;
		this.nested = deps.nested;
		this.platform = platform;
		this.#open = new Controllable<boolean>({
			source: deps.open,
			default: () => props().defaultOpen ?? false,
			name: kind.name,
			state: "open",
		});
		this.#record = new PopupOpenRecord<T>({
			heardOpen: this.#open.current,
			openMethod: kind.behavior.openMethod,
			instantType: kind.behavior.instantType,
		});
		this.#pipeline = new PopupOpenPipeline<Details, Source, T>(props, {
			open: this.#open,
			record: this.#record,
			hooks: this.#hooks,
			dropped: () => this.hover?.closedFromOutside(),
			closeTrigger: () =>
				kind.behavior.closeTrigger === "none" ? undefined : this.activeTrigger.closeTrigger(),
			announce: this.announce,
			commit: ({ next, details, source }) => {
				this.activeTrigger.commit(next, details.trigger, source.triggerId);
				const instantType = kind.behavior.instantType;
				if (instantType === "hover") {
					this.#record.setInstant(hoverOpenInstantType(next, details.reason, this.#record.instant));
				} else if (instantType === "press") {
					const keyboardClick = source.keyboardClick === true;
					this.#record.setInstant(pressOpenInstantType(next, details.reason, keyboardClick));
				}
				if (dropsPayload(kind.behavior.payloadWithoutTrigger, next, this.activeTriggerId)) {
					this.#payload = undefined;
				}
			},
			unmount: this.unmount,
		});
		this.presence = new Presence(() => ({ open: this.#shown }), {
			scheduler: platform.scheduler,
			animateInitialOpen: deps.animateInitialOpen,
		});
		this.activeTrigger = new ActiveTriggerStore<T>(
			() => ({
				open: this.open,
				mounted: this.presence.mounted,
				triggerId: props().triggerId,
				defaultTriggerId: props().defaultTriggerId,
			}),
			{
				triggers: this.triggers,
				reportTriggerChange: (step) => this.#record.triggerChanged(step),
				// A kind whose row says so closes when its active trigger unmounts.
				lost:
					kind.behavior.lostTrigger === "close"
						? {
								scheduler: platform.scheduler,
								close: () => this.#hooks.lostTrigger?.() ?? this.closeWithoutEvent(REASONS.none),
							}
						: undefined,
			},
		);
		this.hover = kind.behavior.hover
			? new HoverInteraction<T>({ scheduler: platform.scheduler })
			: null;
		this.guards = kind.behavior.trigger?.focusGuards ? new TriggerFocusGuards<T>() : undefined;
		// The dismissal's answers, asked whenever one is decided: the row's press type, under the kind's.
		const dismissProps = (): DismissInteractionProps => ({
			outsidePressEvent: kind.behavior.outsidePress,
			...this.#answers.dismissProps?.(),
		});
		this.dismiss = new DismissInteraction<T>(dismissProps, {
			popup: this,
			// A generic `Details` hides that the dismissal's reasons are among the store's.
			close: (details: DismissChangeDetails<T>) => this.setOpen(false, details),
		});
	}

	/** Whether the popup is open. */
	get open(): boolean {
		return this.#open.current;
	}

	/**
	 * The open value the store last heard of. It differs from {@link open} only after a bound
	 * `open` changed from outside, until the store's watch hears of it.
	 */
	get heardOpen(): boolean {
		return this.#record.heardOpen;
	}

	/** Why the popup skips its transitions, as stored: also a stale `trigger-change` while closed. */
	get storedInstantType(): InstantType {
		return this.#record.instant;
	}

	/** The event that opened the popup; a click-like one isn't replaced by a later hover one. */
	get openEvent(): AnyPlatformEvent<T> | undefined {
		return this.#record.openEvent;
	}

	/** {@link openEvent}'s type, in core's vocabulary (the change's `eventType`). */
	get openEventType(): InteractionEventType | undefined {
		return this.#record.openEventType;
	}

	/**
	 * The tree of nested popups, shared with ancestors: the Root's, unless the kind moved its node
	 * to another ({@link moveNode}).
	 */
	get tree(): PopupTree<T> | null {
		return this.#tree;
	}

	/** The popup's node in the popup tree, once its Positioner joins it. */
	get nodeId(): string | undefined {
		return this.#nodeId;
	}

	/** The Popup part's element, while it is mounted. */
	get popupElement(): T["element"] | null {
		return this.#popupElement;
	}

	/** The Positioner's element: the positioned element that holds the popup (see `placedBy`). */
	get positionerElement(): T["element"] | null {
		return this.behavior.placedBy === "popup" ? this.#popupElement : this.#positionerElement;
	}

	/** The payload of the trigger that opened the popup. */
	get payload(): Payload | undefined {
		return this.#payload;
	}

	/** The reason of the last accepted open change, until the popup unmounts. */
	get openChangeReason(): string | null {
		return this.#record.reason;
	}

	/** How the popup was opened, while it is open (also after, if the row keeps it). */
	get openMethod(): InteractionType | null {
		return this.#record.method;
	}

	/** Whether closing waits for {@link unmount} instead of unmounting on its own. */
	get preventUnmountingOnClose(): boolean {
		return this.#record.preventsUnmount;
	}

	/** Whether the Positioner is `inert`: while closed, if the row says so. */
	get positionerInert(): boolean {
		return !this.open && this.behavior.positioner?.inertWhileClosed === true;
	}

	/** Whether a trigger opens the popup on hover: for a kind hover opens, unless it is disabled. */
	triggerHoverEnabled(openOnHover: boolean, disabled: boolean): boolean {
		return !disabled && this.#answers.triggerHoverEnabled(openOnHover);
	}

	/** Whether the trigger with `triggerId` renders the focus guards: if the row says so. */
	hasTriggerFocusGuards(triggerId: string | undefined): boolean {
		return this.#answers.hasTriggerFocusGuards(triggerId);
	}

	/** The Popup's default initial focus, from the row: the popup itself, or its first tabbable element (`true`). */
	defaultInitialFocus = (interactionType: InteractionType): T["element"] | null | true =>
		opensPopupFirst(this.behavior.initialFocus, interactionType) ? this.popupElement : true;

	/** The Popup's initial focus: its `initialFocus` prop when given, else the kind's default. */
	resolveInitialFocus<Target>(
		initialFocus: Target | undefined,
	): Target | true | ((interactionType: InteractionType) => T["element"] | null | true) {
		const fallback = this.behavior.initialFocus ? this.defaultInitialFocus : true;
		return initialFocus === undefined ? fallback : initialFocus;
	}

	/** The popup id for the trigger that owns the open popup, or for the only trigger. */
	triggerPopupId(triggerId: string | undefined): string | undefined {
		if (this.activeTrigger.isOpenedBy(triggerId)) {
			return this.popupId;
		}
		const onlyTrigger = triggerId !== undefined && this.activeTrigger.hasOnlyTrigger;
		return onlyTrigger ? this.popupId : undefined;
	}

	/** Whether the trigger with `triggerId` opened the popup: its `aria-expanded`. */
	isOpenedBy(triggerId: string | undefined): boolean {
		return this.activeTrigger.isOpenedBy(triggerId);
	}

	/** Calls `listener` with each open change, with its reason and event; returns the removal. */
	followOpenChanges(listener: (details: OpenChangeDetails<T>) => void): () => void {
		return this.events.on("openchange", listener);
	}

	// 4. Intents
	/** Blocks pointer input outside a hover-opened popup, or frees it; a popup hover never opens has none. */
	setPointerBlock = (block: boolean): void => {
		this.hover?.setBlockPointerEvents(block);
	};

	/** Frees the pointer input a hover block holds. */
	clearPointerBlock = (): void => {
		this.hover?.clearPointerBlock();
	};

	/** Makes `value` the popup's mounted Positioner until the returned release. */
	claimPositioner = (token: object, value: PositionerStore<T>): (() => void) =>
		this.positionerClaim.claim(token, value);

	/** The Popup part's element; `null` once it is gone, and the popup's hover goes with it. */
	setPopupElement = (element: T["element"] | null): void => {
		this.#popupElement = element;
		if (element === null) {
			this.hover?.stop();
		}
	};

	/** Sets the Positioner part's element, `null` when it unmounts. */
	setPositionerElement = (element: T["element"] | null): void => {
		this.#positionerElement = element;
	};

	/** Why the popup skips its transitions (`data-instant`). */
	setInstantType = (value: InstantType): void => {
		this.#record.setInstant(value);
	};

	/**
	 * Forgets the event that opened the popup, so the popup counts as hover-opened again: leaving
	 * it closes it (a press-opened menu switched to another item by hovering).
	 */
	forgetOpenEvent = (): void => {
		this.#record.forgetOpenEvent();
	};

	/** Records how the popup is being opened (the trigger calls it before the open change). */
	setOpenMethod = (method: InteractionType | null): void => {
		this.#record.setMethod(method);
	};

	/** Applies the owning trigger's forwarded data: the payload, then the kind's own. */
	applyTriggerData = (data: Data): void => {
		this.#payload = data.payload;
		this.#applyKindData?.(data);
	};

	/**
	 * Registers a trigger element under `id`: refreshes the active trigger's element and data, or
	 * claims an open popup that has no active trigger.
	 * Returns the unregistration, which leaves a replacement registered under the same id alone.
	 */
	registerTrigger = (id: string, element: T["element"], data: Data): (() => void) =>
		this.activeTrigger.register(id, element, () => this.applyTriggerData(data));

	/**
	 * A trigger reads this popup until the returned leave: it unmounts, or its handle gives it
	 * another popup. The popup's hover timers and safe polygon never outlive a trigger that left.
	 */
	joinTrigger = (): (() => void) => () => this.hover?.stop();

	/** While the trigger `id` owns the mounted popup, its element and data are the popup's. */
	forwardTriggerData = (id: string, element: T["element"] | null, data: Data): void => {
		this.activeTrigger.forward(id, element, () => this.applyTriggerData(data));
	};

	/**
	 * Opens or closes the popup through its pipeline: a close while closed is dropped, then the
	 * kind's hook, `onOpenChange` (may cancel), the open-change event, the commit and the kind's
	 * after-hook. `source` is what the platform knows of the change. Returns whether it went through.
	 */
	setOpen = (
		next: boolean,
		eventDetails: PopupRequestDetails<Details, T>,
		source: Source = {} as Source,
	): boolean => !this.#detached && this.#pipeline.setOpen(next, eventDetails, source);

	/**
	 * For a handle: an imperative open change. `event` is the platform's event for a change with no
	 * native one; an imperative change has no event type, so it records its reason.
	 */
	openImperatively = (
		open: boolean,
		event: PlatformEvent<T, typeof REASONS.imperativeAction>,
		trigger: T["element"] | undefined,
		triggerId?: string,
	): void => {
		// A generic `Details` hides that the reason is one of the store's.
		const details = createChangeEventDetails<typeof REASONS.imperativeAction, {}, T>(
			REASONS.imperativeAction,
			event,
			trigger,
		);
		this.setOpen(open, details, {
			triggerId,
			eventType: REASONS.imperativeAction,
		} as Source);
	};

	/**
	 * Tells the interactions of an open change after recording its open event, before the commit,
	 * so listeners read the previous state. {@link setOpen} calls it once `onOpenChange` accepted
	 * the change.
	 */
	announce = (
		open: boolean,
		details: PopupChangeEventDetails<T>,
		source: OpenChangeSource,
	): void => {
		if (this.#detached) {
			return;
		}
		const wasOpen = this.open;
		// The trigger the request names, resolved the way the commit that follows resolves it.
		const triggers = this.activeTrigger;
		const triggerChanged = namesOtherTrigger(
			triggers.idOf(details.trigger) ?? (details.trigger ? (source.triggerId ?? null) : null),
			triggers.id,
		);
		const event = details.event as AnyPlatformEvent<T>;
		this.#record.announce({
			open,
			wasOpen,
			triggerChanged,
			event,
			eventType: source.eventType,
		});
		// A close and reopen in one update never renders closed: the dismissal hears of it here.
		if (!open) {
			this.dismiss.closed();
		}
		this.events.emit("openchange", {
			open,
			reason: details.reason,
			event,
			nested: this.nested,
			trigger: details.trigger,
		});
	};

	/**
	 * Adds the popup's node to the popup tree, under `parentId`: popups nested in its Positioner
	 * are its children. Returns the removal. The Positioner's wiring calls it while it is mounted.
	 */
	joinPopupTree = (id: string, parentId: string | null): (() => void) => {
		const node = { id, parentId, context: this };
		this.#tree?.addNode(node);
		this.#node = node;
		this.#nodeId = id;
		return () => {
			this.#tree?.removeNode(node);
			if (this.#node === node) {
				this.#node = null;
			}
		};
	};

	/**
	 * Moves the popup into `tree` under `parentId`: the node it joined with, if any, leaves its tree
	 * for `tree` as the same object (a menu follows the tree of the trigger it is open from).
	 */
	moveNode = (tree: PopupTree<T> | null, parentId: string | null): void => {
		const node = this.#node;
		if (node && tree !== this.#tree) {
			this.#tree?.removeNode(node);
			tree?.addNode(node);
		}
		this.#tree = tree;
		if (node) {
			node.parentId = parentId;
		}
	};

	/**
	 * The exit animations finished: ends the closing phase and the opening. Ignored while open or
	 * already unmounted, so calling it after the automatic unmount doesn't complete twice.
	 */
	unmount = (): void => {
		// A Root's `actions.unmount()` may run in a user's effect.
		untrack(() => {
			// Called during an open change that may close: decided once it commits.
			if (this.open && this.#pipeline.waitsToUnmount()) {
				return;
			}
			if (this.#shown || !this.presence.complete()) {
				return;
			}
			// A popup kept open while hidden (a disabled tooltip) keeps its trigger for when it shows.
			// So does an opening requested since the close that a bound `open` hasn't applied yet
			// (a trigger pressed during the exit): it keeps the trigger it named.
			if (!this.open && !this.#record.requested) {
				this.activeTrigger.set(null, null);
			}
			this.#record.unmounted();
			this.#hooks.unmounted?.();
			callUser(this.#props().onOpenChangeComplete, false);
		});
	};

	/**
	 * The enter animations finished: reports a finished opening, once per opening (a popup element
	 * that remounts while open, as in a replaced portal container, reports nothing more).
	 */
	completeOpen = (): void => {
		const session = this.#record.session;
		if (this.open && this.#completedSession !== session) {
			this.#completedSession = session;
			callUser(this.#props().onOpenChangeComplete, true);
		}
	};

	/**
	 * Closes the popup for a reason no native event carries (`none`, `disabled`), and returns
	 * whether `onOpenChange` let it.
	 */
	closeWithoutEvent = (reason: typeof REASONS.none | typeof REASONS.disabled): boolean => {
		// A generic `T` hides that the platform's event for both reasons is its event for `none`.
		const event = this.#changeEvent() as PlatformEvent<T, typeof reason>;
		const details = createChangeEventDetails<typeof reason, {}, T>(reason, event);
		// A generic `Details` hides that both reasons are among the store's.
		this.setOpen(false, details);
		return !details.isCanceled;
	};

	// 5. Lifetime: dev warnings, transition status frames, and the bookkeeping that follows open
	// state. Called once by the Root part.
	/** Starts the store's effects. Call once, while the Root initialises. */
	connect(): void {
		this.#open.connect();
		this.presence.connect();

		const hover = this.hover;
		if (hover) {
			// Hover timers and the safe polygon never outlive the popup.
			$effect(() => () => hover.stop());
		}
		// Follows `open` however it changed, since a bound `open` set from outside passes no request.
		// A close the store had not heard of came from outside, so hover is told here. `heardOpen` is
		// watched too: a request and the app can cancel out in one update (`openValuesToFollow`).
		let followed: boolean | undefined;
		const follow = (open: boolean) => {
			const record = this.#record;
			const fromOutside = closesUnheard(open, record.heardOpen);
			record.follow(open);
			if (open) {
				// A new opening starts a new close cycle, and stacks above the popups open now.
				record.opened();
				this.dismiss.opened();
			} else {
				// On `open` alone: a trigger that registers while closed keeps a just-recorded method.
				record.closed();
				if (fromOutside) {
					hover?.closedFromOutside();
				}
				hover?.resetAfterClose();
			}
			this.#hooks.openChanged?.(open);
			followed = open;
		};
		// `open` and `heardOpen`, followed in the order `openValuesToFollow` gives.
		watch([() => this.open, () => this.#record.heardOpen], ([open, heard]) => {
			for (const value of openValuesToFollow(open, heard, followed)) {
				follow(value);
			}
		});

		// The active trigger follows registrations.
		this.activeTrigger.connect();

		// The dismissal's bookkeeping around the platform's listeners.
		this.dismiss.connect();
	}
}
