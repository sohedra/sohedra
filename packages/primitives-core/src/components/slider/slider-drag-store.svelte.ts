import {
	createChangeEventDetails,
	type PlatformEvent,
	type PlatformTypes,
	type Point,
	REASONS,
} from "../../foundation/kernel/index.js";
import {
	type MeasuredThumb,
	type MeasuredTrack,
	pickPressedThumb,
	resolveThumbCollision,
	type SliderProposal,
	trackFraction,
	validateMinimumDistance,
	valueFromFraction,
} from "./slider-rules.js";
import type {
	SliderRootChangeEventDetails,
	SliderRootChangeEventReason,
	SliderThumbCollisionBehavior,
	SliderValue,
} from "./slider-types.js";

/** Moves after a press before the gesture counts as a drag (`data-dragging`). */
const INTENTIONAL_DRAG_COUNT_THRESHOLD = 2;

/** Where the pointer is, and the control it moves along (`null` while it isn't rendered). */
export interface SliderPointerPosition {
	readonly point: Point;
	readonly track: MeasuredTrack | null;
}

/** A press on the control: the pointer, the control, and the thumbs in document order. */
export interface SliderPressPosition extends SliderPointerPosition {
	readonly thumbs: readonly (MeasuredThumb | null)[];
}

/** A press that starts a gesture: where it is, the kind of input, and whether the thumb has focus. */
export interface SliderPressInput extends SliderPressPosition {
	/**
	 * `pointer` for a pointer press (mouse, pen, or a finger the platform reports as a pointer);
	 * `touch` for a touch the platform reports without one.
	 */
	readonly kind: "pointer" | "touch";
	/** Whether the thumb the press drives already has focus (looked up once it's known). */
	readonly thumbFocused: boolean | ((thumbIndex: number) => boolean);
}

/**
 * What a press asks of the platform: the thumb it drives, when that thumb takes focus, and
 * whether the value jumps to the pointer (`apply` the proposal as a `track-press`).
 */
export interface SliderPress {
	readonly proposal: SliderProposal;
	readonly jump: boolean;
	/**
	 * `now`, or `next-frame` (after the press settles), or `keep`: the thumb has focus already, and
	 * the press must not move it (the web prevents the pointer's default).
	 */
	readonly focus: "now" | "next-frame" | "keep";
}

type PointerReason = typeof REASONS.trackPress | typeof REASONS.drag;

/** What a press reads and calls on its slider: `SliderStore` is one. */
export interface SliderDragView<T extends PlatformTypes = PlatformTypes> {
	readonly values: readonly number[];
	readonly min: number;
	readonly max: number;
	readonly step: number;
	readonly minStepsBetweenValues: number;
	readonly vertical: boolean;
	readonly rtl: boolean;
	/** Whether inset thumbs stay inside the control (`thumbAlignment` edge). */
	readonly inset: boolean;
	readonly isArrayValue: boolean;
	readonly thumbCollisionBehavior: SliderThumbCollisionBehavior;
	/** The reason of the last applied change. */
	readonly lastChangeReason: SliderRootChangeEventReason;
	/** The thumbs, in document order. */
	readonly thumbs: { elementAt(index: number): T["element"] | null };
	setActive(index: number): void;
	setValue(next: SliderValue, details: SliderRootChangeEventDetails<T>): boolean;
	commitValue(
		value: SliderValue,
		reason: SliderRootChangeEventReason,
		event: PlatformEvent<T, SliderRootChangeEventReason>,
	): void;
}

/** What a press is given once, when it is built. */
export interface SliderDragStoreDeps<T extends PlatformTypes = PlatformTypes> {
	/** The slider the press reads and changes. */
	readonly root: SliderDragView<T>;
}

/**
 * A pointer press on a slider's control, from the press to the release: which thumb it drives,
 * where the pointer grabbed it, the values when it started (a pushed thumb returns towards them),
 * and the value to commit. Every move is a value change, as a key press is; only whether the
 * gesture counts as a drag is state.
 */
export class SliderDragStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #root: SliderDragView<T>;

	// 3. State
	#dragging = $state(false);

	// Nothing renders these: the pressed thumb (a thumb's press sets it before the control's), the
	// pointer's distance from its center, the values at the press, the values last applied, the
	// value to commit, the inset of the track's ends, and the moves since the press.
	#pressedIndex = -1;
	#grabOffset: number | null = null;
	#pressedValues: readonly number[] | null = null;
	#latestValues: readonly number[] = [];
	#valuesSeen: readonly number[] | null = null;
	#interactionValue: SliderValue | null = null;
	#insetOffset = 0;
	#moves = 0;

	/** Pure: reads no context. */
	constructor(deps: SliderDragStoreDeps<T>) {
		this.#root = deps.root;
	}

	/** Whether a thumb is being dragged. */
	get dragging(): boolean {
		return this.#dragging;
	}

	/** The thumb the press drives, or `-1`. */
	get pressedIndex(): number {
		return this.#pressedIndex;
	}

	/** Whether the press started on a thumb (its grab offset is known). */
	get pressedOnThumb(): boolean {
		return this.#grabOffset !== null;
	}

	/**
	 * Where the pointer would put the thumbs, for the pressed thumb: `null` without a control or a
	 * pressed thumb.
	 */
	proposal(position: SliderPointerPosition): SliderProposal | null {
		const root = this.#root;
		const thumbIndex = this.#pressedIndex;
		const values = root.values;
		if (!position.track || thumbIndex < 0 || thumbIndex >= values.length) {
			if (thumbIndex >= values.length) {
				this.#interactionValue = null;
			}
			return null;
		}
		const { min, max, step } = root;
		const fraction = trackFraction(position.point, position.track, {
			vertical: root.vertical,
			rtl: root.rtl,
			inset: this.#insetOffset,
			grabOffset: this.#grabOffset ?? 0,
		});
		const nextValue = valueFromFraction(fraction, min, max, step);
		if (values.length <= 1) {
			return {
				value: root.isArrayValue ? [nextValue] : nextValue,
				thumbIndex,
				didSwap: false,
			};
		}
		return resolveThumbCollision({
			behavior: root.thumbCollisionBehavior,
			values,
			currentValues: this.#latest(),
			initialValues: this.#pressedValues,
			pressedIndex: thumbIndex,
			nextValue,
			min,
			max,
			step,
			minStepsBetweenValues: root.minStepsBetweenValues,
		});
	}

	/** The values the gesture last applied, or the slider's values once they changed since. */
	#latest(): readonly number[] {
		const values = this.#root.values;
		if (values !== this.#valuesSeen) {
			this.#valuesSeen = values;
			this.#latestValues = values;
		}
		return this.#latestValues;
	}

	#setLatest(values: readonly number[]) {
		this.#latestValues = values;
		this.#valuesSeen = this.#root.values;
	}

	#updatePressedThumb(index: number) {
		this.#pressedIndex = index;
		if (!this.#root.thumbs.elementAt(index)) {
			this.#grabOffset = null;
		}
	}

	// 4. Intents
	/** A thumb was pressed `grabOffset` px from its center, before the press reaches the control. */
	pressThumb = (index: number, grabOffset: number): void => {
		this.#pressedIndex = index;
		this.#grabOffset = grabOffset;
	};

	/** A press on a disabled thumb: nothing is pressed. */
	resetPressedThumb = (): void => {
		this.#pressedIndex = -1;
		this.#grabOffset = null;
	};

	/**
	 * A press on the control started a gesture: picks the thumb it drives and measures the track's
	 * inset. Returns where the pointer puts the thumbs, or `null` when no thumb can move.
	 */
	start = (position: SliderPressPosition): SliderProposal | null => {
		const root = this.#root;
		const values = root.values;
		this.#pressedValues = values.length > 1 ? values.slice() : null;
		this.#interactionValue = null;
		this.#setLatest(values);

		const coordinate = root.vertical ? position.point.y : position.point.x;
		const pressed = this.#pressedIndex;
		const closest = pickPressedThumb(pressed, values, root.max, position.thumbs, coordinate);
		if (closest > -1 && closest !== pressed) {
			this.#updatePressedThumb(closest);
		}
		const thumb = position.thumbs[closest];
		if (root.inset && thumb) {
			this.#insetOffset = thumb.size / 2;
		}
		return this.proposal(position);
	};

	/**
	 * A press on the control starts a gesture. A pointer press is a drag at once and jumps the
	 * value only from the track (a thumb follows the pointer from where it was grabbed); a touch
	 * press waits for the drag threshold and always jumps. `null` when no thumb can move.
	 */
	press = (input: SliderPressInput): SliderPress | null => {
		const proposal = this.start(input);
		if (proposal == null) {
			return null;
		}
		const thumbFocused =
			typeof input.thumbFocused === "function"
				? input.thumbFocused(proposal.thumbIndex)
				: input.thumbFocused;
		let focus: SliderPress["focus"] = "now";
		if (input.kind === "pointer") {
			focus = thumbFocused ? "keep" : "next-frame";
			this.#dragging = true;
		}
		this.#moves = 0;
		return { proposal, focus, jump: input.kind === "touch" || !this.pressedOnThumb };
	};

	/**
	 * Applies a pointer's value. An applied swap hands the gesture to the thumb that took the
	 * pressed one's place (the caller moves focus to it). Returns whether the value was applied.
	 */
	apply = (
		proposal: SliderProposal,
		reason: PointerReason,
		event: PlatformEvent<T, PointerReason>,
	): boolean => {
		const applied = this.#root.setValue(
			proposal.value,
			createChangeEventDetails(reason, event, undefined, { activeThumbIndex: proposal.thumbIndex }),
		);
		if (applied) {
			this.#interactionValue = proposal.value;
			this.#setLatest(Array.isArray(proposal.value) ? proposal.value : [proposal.value]);
			// Only an applied swap moves the gesture: a canceled one keeps the pressed thumb.
			if (proposal.didSwap) {
				this.#updatePressedThumb(proposal.thumbIndex);
			}
		}
		return applied;
	};

	/**
	 * The pointer moved: after a couple of moves the gesture is a drag, and the value follows the
	 * pointer within the minimum distance. Returns the applied proposal (the caller focuses a thumb
	 * it swapped to), or `null`.
	 */
	move = (
		position: SliderPointerPosition,
		event: PlatformEvent<T, typeof REASONS.drag>,
	): SliderProposal | null => {
		this.#moves += 1;
		const proposal = this.proposal(position);
		const root = this.#root;
		if (
			!proposal ||
			!validateMinimumDistance(proposal.value, root.step, root.minStepsBetweenValues)
		) {
			return null;
		}
		if (!this.#dragging && this.#moves > INTENTIONAL_DRAG_COUNT_THRESHOLD) {
			this.#dragging = true;
		}
		return this.apply(proposal, REASONS.drag, event) ? proposal : null;
	};

	/**
	 * The press ended: no thumb is active or dragged, and the last applied value is committed with
	 * the reason of the last change (unless the thumbs changed in number meanwhile).
	 */
	end = (event: PlatformEvent<T, SliderRootChangeEventReason>): void => {
		const root = this.#root;
		root.setActive(-1);
		this.#dragging = false;
		this.#grabOffset = null;
		const value = this.#interactionValue;
		if (Array.isArray(value) && value.length !== root.values.length) {
			this.#interactionValue = null;
		} else if (value != null) {
			root.commitValue(value, root.lastChangeReason, event);
		}
		this.#pressedIndex = -1;
	};

	/** The gesture's listeners stopped: forget its values. */
	stop = (): void => {
		this.#pressedValues = null;
		this.#interactionValue = null;
	};
}
