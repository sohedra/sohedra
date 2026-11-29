import type { HoverInteraction } from "../../foundation/hover/index.js";
import {
	createChangeEventDetails,
	type PlatformEvent,
	type PlatformTypes,
	REASONS,
} from "../../foundation/kernel/index.js";
import {
	hoverOpenInstantType,
	type OpenChangeSource,
	POPUP_BEHAVIOR,
	type PopupHooks,
	type PopupRequest,
	PopupStore,
	type PopupStoreDeps,
	type PopupStoreKind,
	type PopupStoreProps,
	type PopupTree,
	type PopupTriggerData,
} from "../../foundation/popup/index.js";
import type { AnchoredViewportState, PositionerStore } from "../../foundation/position/index.js";
import type { PreviewCardHandle } from "./preview-card-handle.js";
import {
	anchorsHoverPoint,
	type InlineRectCoords,
	PREVIEW_CARD_CLOSE_DELAY,
	previewCardInstantType,
	previewCardInteractionsActive,
} from "./preview-card-rules.js";
import type {
	PreviewCardBackdropState,
	PreviewCardInstantType,
	PreviewCardPopupState,
	PreviewCardPositionerState,
	PreviewCardRootChangeEventDetails,
	PreviewCardTriggerState,
	PreviewCardViewportState,
} from "./preview-card-types.js";

/** The PreviewCard.Root props the store reads. The `open` binding is one of the deps. */
export interface PreviewCardStoreProps<Payload, T extends PlatformTypes> extends PopupStoreProps<
	PreviewCardRootChangeEventDetails<T>
> {
	/** The handle that controls the card and its detached triggers. */
	readonly handle?: PreviewCardHandle<Payload> | undefined;
}

/** What a preview card is given once: the popup's deps, and what is around its Root. */
export interface PreviewCardStoreDeps<
	T extends PlatformTypes = PlatformTypes,
> extends PopupStoreDeps<T> {
	/** The platform's event for a change no native event caused (the trigger unmounting). */
	readonly changeEvent: () => PlatformEvent<T, typeof REASONS.none>;
	/**
	 * The popup tree the card is rendered in, when it isn't its own: an outermost card starts a
	 * tree, so a press in it marks the enclosing popup in this one.
	 */
	readonly enclosingTree?: PopupTree<T> | null | undefined;
}

/** What the platform knows about a card's open change, passed with {@link PreviewCardStore.setOpen}. */
export interface PreviewCardOpenChangeSource<
	T extends PlatformTypes = PlatformTypes,
> extends OpenChangeSource {
	/** For a hover open: the point on the trigger, with the line under it, the card anchors to. */
	readonly inlinePoint?: InlineRectCoords<T["element"]> | undefined;
}

/** Data the trigger that owns the card forwards to it. */
export interface PreviewCardTriggerData<Payload> extends PopupTriggerData<Payload> {
	readonly closeDelay: number;
}

type Details<T extends PlatformTypes> = PreviewCardRootChangeEventDetails<T>;
type Source<T extends PlatformTypes> = PreviewCardOpenChangeSource<T>;

/** PreviewCard's kind of popup: its name and its behaviour row. */
const PREVIEW_CARD_KIND: PopupStoreKind = {
	name: "PreviewCard",
	behavior: POPUP_BEHAVIOR.previewCard,
};

/** A preview card's state, shared by its parts through the web's `PreviewCardRootContext`. */
export class PreviewCardStore<
	Payload = unknown,
	T extends PlatformTypes = PlatformTypes,
> extends PopupStore<Payload, T, Details<T>, Source<T>> {
	// 1. Inputs
	readonly #props: () => PreviewCardStoreProps<Payload, T>;
	readonly #changeEvent: () => PlatformEvent<T, typeof REASONS.none>;
	readonly #enclosingTree: PopupTree<T> | null;

	/**
	 * What PreviewCard adds to the open pipeline: each accepted change sets the instant type it
	 * implies and drops the payload of an opening no trigger owns, a hover opening anchors to the
	 * point it carries, the card forgets that point when it unmounts, and an active trigger that
	 * unmounts closes it.
	 */
	protected readonly hooks: PopupHooks<Details<T>, Source<T>> = {
		opened: (_card, request) => {
			this.#accepted(request);
			const point = request.source.inlinePoint;
			const trigger = request.details.trigger;
			if (anchorsHoverPoint(request.details.reason, point, trigger, this.#inlinePoint?.element)) {
				this.#inlinePoint = point;
			}
		},
		closed: (_card, request) => this.#accepted(request),
		unmounted: () => {
			this.#inlinePoint = undefined;
		},
		lostTrigger: () => this.#closeWithoutEvent(),
	};

	// 2. Owned objects
	/** The card's hover state, always built: PreviewCard's behaviour row has `hover`. */
	declare readonly hover: HoverInteraction<T>;

	// Forwarded from the trigger that owns the card.
	#closeDelay = $state(PREVIEW_CARD_CLOSE_DELAY);
	// The point a wrapped trigger was hovered at, for the line box the card anchors to: read when
	// the platform positions; nothing renders from it.
	#inlinePoint: InlineRectCoords<T["element"]> | undefined = undefined;

	// 3. Public state. `$derived.by` because `#props` is assigned in the constructor, after these
	// initialisers.
	/** Why the card skips its transitions (`data-instant`). */
	readonly instant: PreviewCardInstantType = $derived.by(() =>
		previewCardInstantType(this.instantType),
	);
	/**
	 * Whether the Root's interactions reach the triggers and the popup: while open or mounted, and
	 * always with a handle (detached triggers then get stable props).
	 */
	readonly interactionPropsActive: boolean = $derived.by(() =>
		previewCardInteractionsActive(this.open, this.mounted, this.#props().handle != null),
	);
	/** The Backdrop part's state. */
	readonly backdropState: PreviewCardBackdropState = $derived.by(() => ({
		open: this.open,
		transitionStatus: this.transitionStatus,
	}));
	/** Whether the Positioner lets pointer input through: while closed. */
	readonly positionerIgnoresPointer: boolean = $derived.by(() => !this.open);
	/** A hovered card stays open. */
	readonly hoverPopupEnabled = true;
	/** A card takes no focus: its Popup manages none. */
	readonly focusManagerDisabled = true;
	/** A card never traps focus. */
	readonly focusManagerModal = false;
	/** A card never locks the page scroll. */
	readonly anchoredScrollLockEnabled = false;
	/** Whether the Positioner is `inert`: while closed, so a closing card takes no focus. */
	readonly positionerInert: boolean = $derived.by(() => !this.open);

	/** Pure: reads no context. `props` is called inside the deriveds, so each prop stays reactive. */
	constructor(props: () => PreviewCardStoreProps<Payload, T>, deps: PreviewCardStoreDeps<T>) {
		super(props, { ...deps, kind: PREVIEW_CARD_KIND });
		this.#props = props;
		this.#changeEvent = deps.changeEvent;
		this.#enclosingTree = deps.enclosingTree ?? null;
	}

	/** The popup tree the card is rendered in (see the `enclosingTree` dep). */
	get enclosingTree(): PopupTree<T> | null {
		return this.#enclosingTree;
	}

	/** The handle that controls the card and its detached triggers. */
	get handle(): PreviewCardHandle<Payload> | undefined {
		return this.#props().handle;
	}

	/** The owning trigger's hover close delay, for the popup. */
	get closeDelay(): number {
		return this.#closeDelay;
	}

	/** Where on a wrapped trigger the card anchors: the hovered point and line, if any. */
	get inlinePoint(): InlineRectCoords<T["element"]> | undefined {
		return this.#inlinePoint;
	}

	/** Every trigger of a card opens it on hover. */
	triggerHoverEnabled(): boolean {
		return true;
	}

	/** A card's trigger renders no focus guards. */
	hasTriggerFocusGuards(): boolean {
		return false;
	}

	/** A card takes no focus: the prop is the only initial focus. */
	resolveInitialFocus<Target>(initialFocus: Target | undefined): Target | true {
		return initialFocus ?? true;
	}

	/** The state of the Trigger part with `triggerId`. */
	triggerState(triggerId: string): PreviewCardTriggerState {
		return { open: this.activeTrigger.isOpenedBy(triggerId) };
	}

	/** The Positioner part's state, from its measured `positioner`. */
	positionerState(positioner: PositionerStore<T>): PreviewCardPositionerState {
		return {
			open: this.open,
			side: positioner.side,
			align: positioner.align,
			anchorHidden: positioner.anchorHidden,
			instant: this.instant,
		};
	}

	/** The Popup part's state, from its Positioner's measured `positioner`. */
	popupState(positioner: PositionerStore<T>): PreviewCardPopupState {
		return {
			open: this.open,
			side: positioner.side,
			align: positioner.align,
			instant: this.instant,
			transitionStatus: this.transitionStatus,
		};
	}

	/** The Viewport part's state, from the state its content store gives. */
	viewportState(viewport: AnchoredViewportState): PreviewCardViewportState {
		return {
			activationDirection: viewport.activationDirection,
			transitioning: viewport.transitioning,
			instant: this.instant,
		};
	}

	// 4. Intents
	/**
	 * The pointer is over the trigger `triggerId` at `point` (`undefined` when it fits on one line):
	 * the card anchors there, unless it is already open from that trigger.
	 */
	trackInlinePoint = (
		triggerId: string | undefined,
		point: InlineRectCoords<T["element"]> | undefined,
	): void => {
		if (!this.activeTrigger.isOpenedBy(triggerId)) {
			this.#inlinePoint = point;
		}
	};

	/** Focus reached a trigger: a focus opening anchors to the whole trigger. */
	clearInlinePoint = (): void => {
		this.#inlinePoint = undefined;
	};

	/** Applies the owning trigger's forwarded data. */
	override applyTriggerData(data: PreviewCardTriggerData<Payload>): void {
		super.applyTriggerData(data);
		this.#closeDelay = data.closeDelay;
	}

	/** An accepted change, after the commit. */
	#accepted({ next, details }: PopupRequest<Details<T>, Source<T>>): void {
		// An open popup without a trigger has no payload.
		if (next && this.activeTriggerId == null) {
			this.clearPayload();
		}
		this.setInstantType(hoverOpenInstantType(next, details.reason, this.storedInstantType));
	}

	/** Closes the card for a change no native event caused, and returns whether it closed. */
	#closeWithoutEvent(): boolean {
		const details = createChangeEventDetails<typeof REASONS.none, {}, T>(
			REASONS.none,
			this.#changeEvent(),
		);
		// A generic `Details` hides that `none` is one of the store's reasons.
		this.setOpen(false, details as Omit<Details<T>, "preventUnmountOnClose">);
		return !details.isCanceled;
	}
}
