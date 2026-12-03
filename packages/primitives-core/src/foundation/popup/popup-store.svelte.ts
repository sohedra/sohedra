/* oxlint-disable max-lines -- One idea, the shared open pipeline; over only while kinds still extend it, through the protected hooks and dismissal answers. */
import { untrack } from "svelte";

import {
	type DismissChangeDetails,
	DismissInteraction,
	type DismissInteractionProps,
} from "../dismiss/index.js";
import { TriggerFocusGuards } from "../focus/index.js";
import { HoverInteraction } from "../hover/index.js";
import {
	type AnyPlatformEvent,
	bound,
	callUser,
	Controllable,
	createChangeEventDetails,
	type InteractionEventType,
	ClaimedValue,
	type Platform,
	type PlatformEvent,
	type PlatformTypes,
	REASONS,
	watch,
} from "../kernel/index.js";
import type { PositionerStore } from "../position/index.js";
import { Presence, type TransitionStatus } from "../presence/index.js";
import { ActiveTriggerStore } from "./popup-active-trigger-store.svelte.js";
import { createRowAnswers, type PopupAnswers, type PopupBehavior } from "./popup-behavior.js";
import { EventEmitter } from "./popup-event-emitter.js";
import { HANDLE_ATTACH } from "./popup-handle.svelte.js";
import {
	awaitsUnmount,
	closesUnheard,
	dropsPayload,
	hoverOpenInstantType,
	keepsOpenEvent,
	namesOtherTrigger,
	opensPopupFirst,
	opensUnheard,
	openValuesToFollow,
	visibleInstantType,
} from "./popup-rules.js";
import type { PopupNode, PopupTree } from "./popup-tree.js";
import { PopupTriggerMap } from "./popup-trigger-map.js";
import type {
	InstantType,
	InteractionType,
	OpenChangeDetails,
	OpenChangeSource,
	PopupChangeEventDetails,
	PopupEvents,
	PopupHooks,
	PopupKindDeps,
	PopupRequest,
	PopupRequestDetails,
	PopupStoreDeps,
	PopupStoreProps,
	PopupTriggerData,
} from "./popup-types.js";

/**
 * What every popup's parts and interactions share: the open state and its one pipeline, the
 * presence, the triggers and their payload, the elements and the tree node. A kind's store owns
 * one, built with the kind's hooks and answers; the platform calls {@link completeOpen} and
 * {@link unmount}.
 */
export class PopupStore<
	Payload = unknown,
	T extends PlatformTypes = PlatformTypes,
	Details extends PopupChangeEventDetails<T> = PopupChangeEventDetails<T>,
	Source extends OpenChangeSource = OpenChangeSource,
	Data extends PopupTriggerData<Payload> = PopupTriggerData<Payload>,
> {
	// 1. Inputs
	/** The kind's hooks for the open pipeline. A field: a change reads it when it runs. */
	protected readonly hooks: PopupHooks<Details, Source, this>;
	readonly #answers: PopupAnswers & ReturnType<typeof createRowAnswers>;
	readonly #kind: PopupKindDeps<Details, Source, Data, this>;
	readonly #props: () => PopupStoreProps<Details>;
	readonly #detached: boolean;
	readonly #imperativeEvent: () => unknown;
	readonly #changeEvent: () => PlatformEvent<T, typeof REASONS.none> | undefined;
	// Compared by value: the store attaches to its handle again only when the handle changes.
	readonly #handle = $derived.by(() => this.#props().handle);

	/** The component name in warnings, e.g. `Popover`. */
	readonly name: string;
	/** The kind's row of the behaviour table: which interactions its parts wire. */
	readonly behavior: PopupBehavior;
	/** The popup element's generated id. */
	readonly defaultPopupId: string;
	/** The tree of nested popups, shared with ancestors. */
	readonly tree: PopupTree<T> | null;
	/** Whether the popup is nested in another popup. */
	readonly nested: boolean;
	/** The platform the popup runs on; its helpers and child stores use it too. */
	readonly platform: Platform<T>;

	// 2. Owned objects
	readonly #open: Controllable<boolean>;
	/** Whether the popup is mounted and where its transition is. */
	readonly presence: Presence;
	/** The popup's registered triggers. */
	readonly triggers: PopupTriggerMap<T> = new PopupTriggerMap<T>();
	/** Which registered trigger the popup belongs to. */
	readonly activeTrigger: ActiveTriggerStore<T>;
	/** The popup's own events: open changes, which its interactions follow. */
	readonly events: EventEmitter<PopupEvents<T>> = new EventEmitter<PopupEvents<T>>();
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
	/** Whether Escape and outside presses inside the popup also reach its ancestors. */
	readonly dismissBubbles: { readonly escapeKey: boolean; readonly outsidePress: boolean } = {
		escapeKey: false,
		outsidePress: true,
	};

	#popupElement: T["element"] | null = $state.raw(null);
	#positionerElement: T["element"] | null = $state.raw(null);
	#payload: Payload | undefined = $state.raw();

	/** Why it last opened or closed. Written by each accepted change; cleared on unmount. */
	#reason: string | null = $state(null);
	/** Whether a close waits for `unmount()`. Set by a close; cleared by an opening, unmount. */
	#preventUnmount = $state(false);
	/** The input that opened it. Set by its trigger before it opens; cleared on close unless kept. */
	#method: InteractionType | null = $state(null);
	/** Why transitions are skipped, as stored. Set by changes and parts; cleared by an opening. */
	#instant: InstantType = $state();
	/** The event that opened it. Set by an accepted opening (`keepsOpenEvent`); cleared on close. */
	#openEvent: AnyPlatformEvent<T> | undefined = undefined;
	/** That event's type, in core's words. Set and cleared with the open event. */
	#openEventType: InteractionEventType | undefined = undefined;
	/** The popup's node in the popup tree. Set when its Positioner joins the tree. */
	#nodeId: string | undefined = undefined;

	// An open change is running; an unmount asked for during it waits for its commit.
	#changing = false;
	#pendingUnmount = false;
	// The open value the store last heard of: committed by an accepted change, or seen by the
	// watch on `open` after a change from outside, which is when an opening must not show what an
	// earlier one stored. A close not heard of when the watch runs came from outside.
	#heardOpen = $state(false);

	// 3. Public state. `$derived.by` because the owned objects are built in the constructor, after
	// these initialisers.
	/** Whether the popup is mounted: while open, and while its exit runs. */
	readonly mounted: boolean = $derived.by(() => this.presence.mounted);
	/** Where the popup's enter or exit transition is. */
	readonly transitionStatus: TransitionStatus = $derived.by(() => this.presence.transitionStatus);
	/** The id of the trigger the popup belongs to: the controlled `triggerId`, else its own. */
	readonly activeTriggerId: string | null = $derived.by(() => this.activeTrigger.id);
	/** The active trigger element, while the popup is mounted. */
	readonly activeTriggerElement: T["element"] | null = $derived.by(
		() => this.activeTrigger.element,
	);
	/**
	 * The element the popup is anchored to and returns focus to: the active trigger, or the last
	 * one while unmounted.
	 */
	readonly anchorElement: T["element"] | null = $derived.by(() => this.activeTrigger.anchor);
	/** Why the popup skips its transitions (`data-instant`). */
	readonly instantType: InstantType = $derived.by(() =>
		visibleInstantType(this.#instant, this.open, this.#heardOpen),
	);
	/** Whether a closed popup is waiting for its exit animations before unmounting. */
	readonly awaitingUnmount: boolean = $derived.by(() =>
		awaitsUnmount(this.open, this.presence.mounted, this.#preventUnmount),
	);
	/** The popup element's id: the one its part claims, else the generated one. */
	readonly popupId: string | undefined = $derived.by(
		() => this.popupIdClaim.current ?? (this.defaultPopupId || undefined),
	);

	/** Pure: reads no context. `props` is called inside the deriveds, so each prop stays reactive. */
	constructor(
		props: () => PopupStoreProps<Details>,
		deps: PopupStoreDeps<T> &
			PopupKindDeps<Details, Source, Data, PopupStore<Payload, T, Details, Source, Data>>,
	) {
		const { kind, platform } = deps;
		this.hooks = deps.hooks ?? {};
		this.#answers = { ...createRowAnswers(kind.behavior, this), ...deps.answers };
		this.#kind = deps;
		this.#nodeId = deps.nodeId;
		this.#props = props;
		this.#detached = deps.detached ?? false;
		this.#imperativeEvent = deps.imperativeEvent ?? (() => undefined);
		this.#changeEvent = deps.changeEvent ?? (() => undefined);
		this.name = kind.name;
		this.behavior = kind.behavior;
		this.defaultPopupId = deps.defaultPopupId;
		this.tree = deps.tree;
		this.nested = deps.nested;
		this.platform = platform;
		this.#open = new Controllable<boolean>({
			source: deps.open,
			default: () => props().defaultOpen ?? false,
			name: kind.name,
			state: "open",
		});
		this.#heardOpen = this.#open.current;
		this.presence = new Presence(() => this, { scheduler: platform.scheduler });
		this.activeTrigger = new ActiveTriggerStore<T>(
			() => ({
				open: this.open,
				mounted: this.presence.mounted,
				triggerId: props().triggerId,
				defaultTriggerId: props().defaultTriggerId,
			}),
			{
				triggers: this.triggers,
				instant: bound(
					() => this.#instant,
					(value) => (this.#instant = value),
				),
			},
		);
		this.hover = kind.behavior.hover
			? new HoverInteraction<T>({ scheduler: platform.scheduler })
			: null;
		this.guards = kind.behavior.trigger?.focusGuards ? new TriggerFocusGuards<T>() : undefined;
		this.dismiss = new DismissInteraction<T>(() => this.dismissProps, {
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
		return this.#heardOpen;
	}

	/** Why the popup skips its transitions, as stored: also a stale `trigger-change` while closed. */
	get storedInstantType(): InstantType {
		return this.#instant;
	}

	/** The event that opened the popup; a click-like one isn't replaced by a later hover one. */
	get openEvent(): AnyPlatformEvent<T> | undefined {
		return this.#openEvent;
	}

	/** {@link openEvent}'s type, in core's vocabulary (the change's `eventType`). */
	get openEventType(): InteractionEventType | undefined {
		return this.#openEventType;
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
		return this.#reason;
	}

	/** How the popup was opened, while it is open (also after, if the row keeps it). */
	get openMethod(): InteractionType | null {
		return this.#method;
	}

	/** Whether closing waits for {@link unmount} instead of unmounting on its own. */
	get preventUnmountingOnClose(): boolean {
		return this.#preventUnmount;
	}

	/**
	 * The kind's answers for its dismissal, asked whenever one is decided: the row's press type,
	 * under the kind's live answers.
	 */
	protected get dismissProps(): DismissInteractionProps {
		return { outsidePressEvent: this.behavior.outsidePress, ...this.#answers.dismissProps?.() };
	}

	// The kind's answers its wiring reads: the kind's live answer, else the row's.
	/** Whether the Popup's focus management is off: for a kind that manages none, and unmounted. */
	get focusManagerDisabled(): boolean {
		return this.#answers.focusManagerDisabled();
	}

	/** Whether the Popup traps focus: never, unless the kind says. */
	get focusManagerModal(): boolean {
		return this.#answers.focusManagerModal();
	}

	/** Whether focus leaving the popup closes it: always, unless the kind says. */
	get closeOnFocusOut(): boolean {
		return this.#answers.closeOnFocusOut();
	}

	/** Whether the page scroll is locked: never, unless the kind says. */
	get anchoredScrollLockEnabled(): boolean {
		return this.#answers.anchoredScrollLockEnabled();
	}

	/** Whether a hovered popup stays open: for a kind hover opens. */
	get hoverPopupEnabled(): boolean {
		return this.#answers.hoverPopupEnabled();
	}

	/** Whether the Positioner lets pointer input through: while closed, if the row says so. */
	get positionerIgnoresPointer(): boolean {
		return this.#answers.positionerIgnoresPointer();
	}

	/** Whether the Positioner is `inert`: while closed, if the row says so. */
	get positionerInert(): boolean {
		return !this.open && this.behavior.positioner?.inertWhileClosed === true;
	}

	/** How long a hover close waits once the pointer leaves the popup: none, unless the kind says. */
	get closeDelay(): number {
		return this.#answers.closeDelay();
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

	// 4. Intents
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
		this.#instant = value;
	};

	/**
	 * Forgets the event that opened the popup, so the popup counts as hover-opened again: leaving
	 * it closes it (a press-opened menu switched to another item by hovering).
	 */
	forgetOpenEvent = (): void => {
		this.#openEvent = undefined;
		this.#openEventType = undefined;
	};

	/** Records how the popup is being opened (the trigger calls it before the open change). */
	setOpenMethod = (method: InteractionType | null): void => {
		this.#method = method;
	};

	/** Applies the owning trigger's forwarded data: the payload, then the kind's own. */
	applyTriggerData(data: Data): void {
		this.#payload = data.payload;
		this.#kind.applyTriggerData?.(data);
	}

	/**
	 * Registers a trigger element under `id`: refreshes the active trigger's element and data, or
	 * claims an open popup that has no active trigger.
	 * Returns the unregistration, which leaves a replacement registered under the same id alone.
	 */
	registerTrigger = (
		id: string,
		element: T["element"],
		data: Parameters<this["applyTriggerData"]>[0],
	): (() => void) => this.activeTrigger.register(id, element, () => this.applyTriggerData(data));

	/**
	 * A trigger reads this popup until the returned leave: it unmounts, or its handle gives it
	 * another popup. The popup's hover timers and safe polygon never outlive a trigger that left.
	 */
	joinTrigger = (): (() => void) => () => this.hover?.stop();

	/** While the trigger `id` owns the mounted popup, its element and data are the popup's. */
	forwardTriggerData = (
		id: string,
		element: T["element"] | null,
		data: Parameters<this["applyTriggerData"]>[0],
	): void => {
		this.activeTrigger.forward(id, element, () => this.applyTriggerData(data));
	};

	/**
	 * Opens or closes the popup: the kind's `open` or `close` hook, `onOpenChange` (may cancel),
	 * the open-change event, the commit, then the `opened` or `closed` hook. `source` is what the
	 * platform knows of the change. Returns whether the change went through.
	 */
	setOpen = (
		next: boolean,
		eventDetails: PopupRequestDetails<Details, T>,
		source: Source = {} as Source,
	): boolean => {
		if (this.#detached) {
			return false;
		}
		const details = eventDetails as Details;
		let accepted = false;
		this.#run(() => {
			const hooks = this.hooks;
			const request: PopupRequest<Details, Source> = { next, details, source };
			if ((next ? hooks.open : hooks.close)?.call(hooks, request) === false) {
				return;
			}
			accepted = this.#propose(request);
			if (accepted) {
				if (this.behavior.instantType === "hover") {
					this.#instant = hoverOpenInstantType(next, details.reason, this.#instant);
				}
				if (dropsPayload(this.behavior.payloadWithoutTrigger, next, this.activeTriggerId)) {
					this.#payload = undefined;
				}
				(next ? hooks.opened : hooks.closed)?.call(hooks, request, this);
			}
		});
		return accepted;
	};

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
		const wasOpen = untrack(() => this.open);
		// The trigger the request names, resolved the way the commit that follows resolves it.
		const triggers = this.activeTrigger;
		const triggerChanged = untrack(() =>
			namesOtherTrigger(
				triggers.idOf(details.trigger) ?? (details.trigger ? (source.triggerId ?? null) : null),
				triggers.id,
			),
		);
		if (!keepsOpenEvent(open, wasOpen, source.eventType, triggerChanged)) {
			this.#openEvent = open ? (details.event as AnyPlatformEvent<T>) : undefined;
			this.#openEventType = open ? source.eventType : undefined;
		}
		this.events.emit("openchange", {
			open,
			reason: details.reason,
			event: details.event as AnyPlatformEvent<T>,
			nested: this.nested,
			trigger: details.trigger,
		});
	};

	/**
	 * Adds the popup's node to the popup tree, under `parentId`: popups nested in its Positioner
	 * are its children. Returns the removal. The Positioner's wiring calls it while it is mounted.
	 */
	joinPopupTree = (id: string, parentId: string | null): (() => void) => {
		const tree = this.tree;
		const node: PopupNode<T> = { id, parentId, context: this };
		tree?.addNode(node);
		this.#nodeId = id;
		return () => tree?.removeNode(node);
	};

	/**
	 * The exit animations finished: ends the closing phase and the opening. Ignored while open or
	 * already unmounted, so calling it after the automatic unmount doesn't complete twice.
	 */
	unmount = (): void => {
		untrack(() => {
			// Called during an open change that may close: decided once it commits.
			if (this.open && this.#changing) {
				this.#pendingUnmount = true;
				return;
			}
			if (this.open || !this.presence.complete()) {
				return;
			}
			this.activeTrigger.set(null, null);
			this.#reason = null;
			this.#preventUnmount = false;
			this.hooks.unmounted?.(this);
			callUser(this.#props().onOpenChangeComplete, false);
		});
	};

	/** The enter animations finished: reports a finished opening. */
	completeOpen = (): void => {
		if (untrack(() => this.open)) {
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

	/**
	 * Runs an open change untracked, since a handle's `open()` may be called in an effect. An
	 * {@link unmount} called during it (from `onOpenChange`, before the close is committed) waits
	 * for the outermost change to finish.
	 */
	#run(change: () => void): void {
		const outer = this.#changing;
		this.#changing = true;
		try {
			untrack(change);
		} finally {
			this.#changing = outer;
		}
		if (!outer && this.#pendingUnmount) {
			this.#pendingUnmount = false;
			// Unmounts only if the popup really closed; a call during a declined close is dropped.
			this.unmount();
		}
	}

	/** `onOpenChange`, the open-change event, then the commit. */
	#propose(request: PopupRequest<Details, Source>): boolean {
		const { next, details, source } = request;
		let preventUnmount = false;
		(details as PopupChangeEventDetails<T>).preventUnmountOnClose = () => {
			preventUnmount = true;
		};
		let accepted = false;
		const notify = (value: boolean, eventDetails: Details) => {
			callUser(this.#props().onOpenChange, value, eventDetails);
			if (!eventDetails.isCanceled) {
				accepted = true;
				this.announce(value, eventDetails, source);
			}
		};
		this.#open.set(next, details, notify);
		if (!accepted) {
			return false;
		}
		// An opening starts a new cycle; a close may keep the popup mounted until `unmount()`.
		if (next) {
			this.#preventUnmount = false;
		} else if (preventUnmount) {
			this.#preventUnmount = true;
		}
		this.#reason = details.reason;
		this.#hear(this.open);
		this.activeTrigger.commit(next, details.trigger, source.triggerId);
		return true;
	}

	/**
	 * The store hears of the open value: an accepted change at once, one from outside in the watch
	 * on `open`. A new opening drops the stored instant type, so it never inherits an earlier one;
	 * a hook that runs after sets the opening's own.
	 */
	#hear(open: boolean): void {
		if (opensUnheard(open, this.#heardOpen)) {
			this.#instant = undefined;
		}
		this.#heardOpen = open;
	}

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
			const fromOutside = closesUnheard(open, this.#heardOpen);
			this.#hear(open);
			if (open) {
				// A new opening starts a new close cycle, and stacks above the popups open now.
				this.#preventUnmount = false;
				this.dismiss.opened();
			} else {
				// On `open` alone: a trigger that registers while closed keeps a just-recorded method.
				if (this.behavior.openMethod !== "kept") {
					this.#method = null;
				}
				if (fromOutside) {
					hover?.closedFromOutside();
				}
				hover?.resetAfterClose();
			}
			this.hooks.openChanged?.(open);
			followed = open;
		};
		// `open` and `heardOpen`, followed in the order `openValuesToFollow` gives.
		watch([() => this.open, () => this.#heardOpen], ([open, heard]) => {
			for (const value of openValuesToFollow(open, heard, followed)) {
				follow(value);
			}
		});

		// The active trigger follows registrations; a kind whose row says so closes when it unmounts.
		const close = () => this.hooks.lostTrigger?.() ?? this.closeWithoutEvent(REASONS.none);
		const closes = this.behavior.lostTrigger === "close";
		this.activeTrigger.connect(closes ? { scheduler: this.platform.scheduler, close } : undefined);

		// The dismissal's bookkeeping around the platform's listeners. A same-flush close and reopen
		// never renders closed; only the open-change event sees it.
		const dismiss = this.dismiss;
		$effect(() => {
			const onOpenChange = (details: OpenChangeDetails<T>) => {
				if (!details.open) {
					dismiss.closed();
				}
			};
			this.events.on("openchange", onOpenChange);
			return () => this.events.off("openchange", onOpenChange);
		});
		// The Root unmounted: drops the dismissal's timers.
		$effect(() => () => dismiss.stop());
		// While closed or not dismissing: a close forgets the press, and the inside mark is cleared
		// when this ends, not now (a close made while focus moves out, by a trigger's focus guard,
		// leaves the focus behaviour's pending focus-out check to read it).
		watch([() => this.open, () => dismiss.enabled], ([open, enabled]) => {
			if (open && enabled) {
				return;
			}
			if (!open) {
				dismiss.reset();
			}
			return dismiss.clearInside;
		});

		// The handle holds this store while it is connected. Attached before the parts inside
		// initialise (a pre-effect runs first), so they can use the handle in their first effects.
		const imperativeEvent = this.#imperativeEvent;
		const handleStore = this.#kind.handleStore ?? this;
		$effect.pre(() => this.#handle?.[HANDLE_ATTACH](handleStore as never, imperativeEvent));
	}
}
