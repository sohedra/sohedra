import type { PlatformTypes, Scheduler } from "../../foundation/kernel/index.js";
import type { PopupTree } from "../../foundation/popup-base/index.js";
import {
	connectHandle,
	type PopupRequest,
	PopupStore,
	type PopupStoreKind,
} from "../../foundation/popup/index.js";
import type { AnchoredViewportState, PositionerStore } from "../../foundation/position/index.js";
import { PREVIEW_CARD_BEHAVIOR } from "./preview-card-behavior.js";
import type { PreviewCardHandle } from "./preview-card-handle.js";
import {
	anchorsHoverPoint,
	PREVIEW_CARD_CLOSE_DELAY,
	previewCardInstantType,
	previewCardInteractionsActive,
} from "./preview-card-rules.js";
import type {
	PreviewCardBackdropState,
	PreviewCardInstantType,
	PreviewCardPopupState,
	PreviewCardPositionerState,
	PreviewCardTriggerState,
	PreviewCardViewportState,
	PreviewCardStoreProps,
	PreviewCardStoreDeps,
	PreviewCardTriggerData,
	Details,
	PreviewCardOpenChangeFacts,
	InlineRectCoords,
} from "./preview-card-types.js";

/** PreviewCard's kind of popup: its name and its behaviour row. */
const PREVIEW_CARD_KIND: PopupStoreKind = {
	name: "PreviewCard",
	behavior: PREVIEW_CARD_BEHAVIOR,
};

/** A preview card's state, shared by its parts through the web's `PreviewCardRootContext`. */
export class PreviewCardStore<Payload = unknown, T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => PreviewCardStoreProps<Payload, T>;
	readonly #scheduler: Scheduler;
	readonly #enclosingTree: PopupTree<T> | null;

	// 2. Owned objects
	/** The card's popup: its open state and pipeline, triggers, hover and dismissal. */
	readonly popup: PopupStore<
		Payload,
		T,
		Details<T>,
		PreviewCardOpenChangeFacts<T>,
		PreviewCardTriggerData<Payload>
	>;

	// Forwarded from the trigger that owns the card.
	#closeDelay = $state(PREVIEW_CARD_CLOSE_DELAY);
	// The point a wrapped trigger was hovered at, for the line box the card anchors to: read when
	// the platform positions; nothing renders from it.
	#inlinePoint: InlineRectCoords<T["element"]> | undefined = undefined;

	// 3. State. `$derived.by` because `#props` is assigned in the constructor, after these
	// initialisers.
	/** Why the card skips its transitions (`data-instant`). */
	readonly instant: PreviewCardInstantType = $derived.by(() =>
		previewCardInstantType(this.popup.instantType),
	);
	/**
	 * Whether the Root's interactions reach the triggers and the popup: while open or mounted, and
	 * always with a handle (detached triggers then get stable props).
	 */
	readonly interactionPropsActive: boolean = $derived.by(() =>
		previewCardInteractionsActive(
			this.popup.open,
			this.popup.mounted,
			this.#props().handle != null,
		),
	);
	/** The Backdrop part's state. */
	readonly backdropState: PreviewCardBackdropState = $derived.by(() => ({
		open: this.popup.open,
		transitionStatus: this.popup.transitionStatus,
	}));

	/** Pure: reads no context. `props` is called inside the deriveds, so each prop stays reactive. */
	constructor(props: () => PreviewCardStoreProps<Payload, T>, deps: PreviewCardStoreDeps<T>) {
		this.#props = props;
		this.#scheduler = deps.platform.scheduler;
		this.#enclosingTree = deps.enclosingTree ?? null;
		// A hover opening anchors to the point it carries; the card forgets it when it unmounts.
		this.popup = new PopupStore(props, {
			...deps,
			kind: PREVIEW_CARD_KIND,
			hooks: {
				opened: (request) => this.#anchorHoverPoint(request),
				unmounted: () => {
					this.#inlinePoint = undefined;
				},
			},
			answers: { closeDelay: () => this.#closeDelay },
			applyTriggerData: (data) => {
				this.#closeDelay = data.closeDelay;
			},
		});
	}

	/** The popup tree the card is rendered in (see the `enclosingTree` dep). */
	get enclosingTree(): PopupTree<T> | null {
		return this.#enclosingTree;
	}

	/** The handle that controls the card and its detached triggers. */
	get handle(): PreviewCardHandle<Payload> | undefined {
		return this.#props().handle;
	}

	/** Where on a wrapped trigger the card anchors: the hovered point and line, if any. */
	get inlinePoint(): InlineRectCoords<T["element"]> | undefined {
		return this.#inlinePoint;
	}

	/** The state of the Trigger part with `triggerId`. */
	triggerState(triggerId: string): PreviewCardTriggerState {
		return { open: this.popup.activeTrigger.isOpenedBy(triggerId) };
	}

	/** The Positioner part's state, from its measured `positioner`. */
	positionerState(positioner: PositionerStore<T>): PreviewCardPositionerState {
		return {
			open: this.popup.open,
			side: positioner.side,
			align: positioner.align,
			anchorHidden: positioner.anchorHidden,
			instant: this.instant,
		};
	}

	/** The Popup part's state, from its Positioner's measured `positioner`. */
	popupState(positioner: PositionerStore<T>): PreviewCardPopupState {
		return {
			open: this.popup.open,
			side: positioner.side,
			align: positioner.align,
			instant: this.instant,
			transitionStatus: this.popup.transitionStatus,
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
		if (!this.popup.activeTrigger.isOpenedBy(triggerId)) {
			this.#inlinePoint = point;
		}
	};

	/** Focus reached a trigger: a focus opening anchors to the whole trigger. */
	clearInlinePoint = (): void => {
		this.#inlinePoint = undefined;
	};

	/** An accepted opening by hover anchors to the point it carries. */
	#anchorHoverPoint({
		details,
		source,
	}: PopupRequest<Details<T>, PreviewCardOpenChangeFacts<T>>): void {
		const point = source.inlinePoint;
		if (anchorsHoverPoint(details.reason, point, details.trigger, this.#inlinePoint?.element)) {
			this.#inlinePoint = point;
		}
	}

	// 5. Lifetime. Called once by PreviewCard.Root.
	/** Starts the store's effects. Call once, while the Root initialises. */
	connect(): void {
		this.popup.connect();
		connectHandle(this, { handle: () => this.handle, scheduler: this.#scheduler });
	}
}
