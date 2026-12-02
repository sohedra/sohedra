import type { PlatformTypes } from "../../foundation/kernel/index.js";
import {
	type MeasuredPosition,
	type PositionedPopupView,
	PositionerStore,
} from "../../foundation/position/index.js";
import type { ToastArrowState, ToastPositionerState } from "./toast-types.js";

/** What Toast.Positioner's store is given once. */
export interface ToastPositionerStoreDeps {
	/** The position before the first computation. */
	readonly initial: MeasuredPosition;
}

/** An anchored toast never follows a trigger, so a move to another trigger never happens. */
const NO_TRIGGER: PositionedPopupView["activeTrigger"] = {
	beginTriggerChange() {},
	cancelTriggerChange() {},
	closeTriggerChange() {},
	forgetLastTrigger() {},
};

/**
 * An anchored toast as positioning reads it: always open and mounted (the toast's own lifecycle
 * decides when it goes), with no trigger, placed against the element Toast.Positioner names. It
 * owns the measured position the Positioner and its Arrow render.
 */
export class ToastPositionerStore<
	T extends PlatformTypes = PlatformTypes,
> implements PositionedPopupView<T> {
	// 2. Owned objects
	/** The measured position the Positioner and the Arrow derive their state from. */
	readonly positioner: PositionerStore<T>;

	// 3. Public state
	#positionerElement: T["element"] | null = $state.raw(null);

	/** Always open: the positioning follows the anchor for the toast's whole life. */
	readonly open = true;
	/** Always mounted, for the same reason. */
	readonly mounted = true;
	/** No transition of its own: the toast's Root carries it. */
	readonly transitionStatus = undefined;
	/** Transitions are never skipped. */
	readonly instantType = undefined;
	/** No trigger: the Positioner's `anchor` is what the toast is placed against. */
	readonly anchorElement = null;
	/** No trigger. */
	readonly activeTriggerElement = null;
	/** No trigger. */
	readonly activeTrigger = NO_TRIGGER;

	/** Toast.Positioner's state. */
	readonly state: ToastPositionerState = $derived.by(() => ({
		side: this.positioner.side,
		align: this.positioner.align,
		anchorHidden: this.positioner.anchorHidden,
	}));
	/** Toast.Arrow's state. */
	readonly arrowState: ToastArrowState = $derived.by(() => ({
		side: this.positioner.side,
		align: this.positioner.align,
		uncentered: this.positioner.arrowUncentered,
	}));

	constructor(deps: ToastPositionerStoreDeps) {
		this.positioner = new PositionerStore<T>(() => ({ keepMounted: true }), {
			initial: deps.initial,
			popup: this,
		});
	}

	/** Toast.Positioner's element, while it is mounted. */
	get positionerElement(): T["element"] | null {
		return this.#positionerElement;
	}

	// 4. Intents

	/** Toast.Positioner's element mounted (`element`) or unmounted (`null`). */
	setPositionerElement = (element: T["element"] | null): void => {
		this.#positionerElement = element;
	};
}
