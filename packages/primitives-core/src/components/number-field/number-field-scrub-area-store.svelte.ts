import { untrack } from "svelte";

import { type PlatformEvent, type PlatformTypes, REASONS } from "../../foundation/kernel/index.js";
import { type ScrubDirection, scrubMove } from "./number-field-rules.js";
import type { NumberFieldStore } from "./number-field-store.svelte.js";
import type { StepModifiers } from "./number-field-types.js";

type ScrubEvent<T extends PlatformTypes> = PlatformEvent<T, typeof REASONS.scrub>;

/** The ScrubArea props the store reads. */
export interface NumberFieldScrubAreaStoreProps {
	/** The axis the area reads. @default "horizontal" */
	readonly direction: ScrubDirection | undefined;
	/** How many pixels the pointer moves before the value steps. @default 2 */
	readonly pixelSensitivity: number | undefined;
}

/** What a scrub area is given once, when it is built. */
export interface NumberFieldScrubAreaStoreDeps<T extends PlatformTypes> {
	/** The number field the area scrubs. */
	readonly root: NumberFieldStore<T>;
}

/**
 * A scrub area: a press starts scrubbing, pointer moves step the value by their movement, and
 * the release commits. The virtual cursor's position is the platform's (it changes every move);
 * the store keeps whether a scrub runs and how the cursor may show.
 */
export class NumberFieldScrubAreaStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => NumberFieldScrubAreaStoreProps;
	readonly #root: NumberFieldStore<T>;

	// 3. Public state
	#scrubbing = $state(false);
	#touchInput = $state(false);
	#pointerLockDenied = $state(false);
	#cursor = $state.raw<T["element"] | null>(null);

	// Nothing renders these: whether a press is down (the source of truth for moves), whether
	// it moved enough to step, and the movement accumulated towards the next step.
	#pressed = false;
	#didMove = false;
	#cumulative = 0;

	/** The axis the area reads. */
	readonly direction: ScrubDirection = $derived.by(() => this.#props().direction ?? "horizontal");

	/** Pure: reads no context. */
	constructor(props: () => NumberFieldScrubAreaStoreProps, deps: NumberFieldScrubAreaStoreDeps<T>) {
		this.#props = props;
		this.#root = deps.root;
	}

	get root(): NumberFieldStore<T> {
		return this.#root;
	}

	/** Whether this area is scrubbing (the root's `scrubbing` covers all of its areas). */
	get scrubbing(): boolean {
		return this.#scrubbing;
	}

	/** Whether the current scrub uses touch (no virtual cursor). */
	get touchInput(): boolean {
		return this.#touchInput;
	}

	/** Whether the platform denied locking the pointer (no virtual cursor). */
	get pointerLockDenied(): boolean {
		return this.#pointerLockDenied;
	}

	/** The virtual cursor element (ScrubAreaCursor), attached by the platform. */
	get cursor(): T["element"] | null {
		return this.#cursor;
	}

	/** Whether a press is down: moves step only then. */
	get pressed(): boolean {
		return this.#pressed;
	}

	// 4. Intents
	/**
	 * A primary press on the area (the platform filters other buttons and prevented events).
	 * Returns whether scrubbing started.
	 */
	start = (touch: boolean): boolean => {
		if (!this.#root.interactive) {
			return false;
		}
		this.#touchInput = touch;
		this.#pressed = true;
		this.#didMove = false;
		this.#cumulative = 0;
		this.#setScrubbing(true);
		return true;
	};

	/** The platform's answer to locking the pointer for the scrub. */
	pointerLockResolved = (denied: boolean): void => {
		this.#pointerLockDenied = denied;
	};

	/** A pointer move while scrubbing: steps once the movement reaches the sensitivity. */
	move = (
		movementX: number,
		movementY: number,
		modifiers: StepModifiers,
		event: ScrubEvent<T>,
	): void => {
		if (!this.#pressed) {
			return;
		}
		const root = this.#root;
		const { cumulative, steps } = scrubMove(
			this.#cumulative,
			movementX,
			movementY,
			untrack(() => this.direction),
			untrack(() => this.#props().pixelSensitivity) ?? 2,
		);
		this.#cumulative = cumulative;
		if (steps === null) {
			return;
		}
		this.#didMove = true;
		const amount = steps * root.stepAmount(modifiers);
		if (amount === 0) {
			return;
		}
		root.releaseText();
		root.increment(Math.abs(amount), {
			direction: amount >= 0 ? 1 : -1,
			event,
			reason: REASONS.scrub,
			modifiers,
		});
	};

	/**
	 * The press ended: scrubbing stops and the value commits. Returns whether the pointer moved
	 * enough to step (a press that didn't is a click).
	 */
	end = (event: ScrubEvent<T>): boolean => {
		const didMove = this.#didMove;
		this.#pressed = false;
		this.#didMove = false;
		this.#setScrubbing(false);
		const root = this.#root;
		root.commit(root.committedValue, REASONS.scrub, event);
		return didMove;
	};

	/**
	 * The area unmounted mid-scrub: scrubbing stops without a commit (no release will come).
	 * Returns whether a scrub was running. Only teardown calls it: becoming disabled or read-only
	 * mid-scrub doesn't abort. The platform stops listening for moves and the release, and the
	 * scrubbing state and the pointer lock stay as they are, as in the original.
	 */
	abort = (): boolean => {
		if (!this.#pressed) {
			return false;
		}
		this.#pressed = false;
		this.#didMove = false;
		this.#root.setScrubbing(false);
		return true;
	};

	/** The platform layer attached the virtual cursor. Returns the release. */
	attachCursor = (element: T["element"]): (() => void) => {
		this.#cursor = element;
		return () => {
			if (untrack(() => this.#cursor) === element) {
				this.#cursor = null;
			}
		};
	};

	#setScrubbing(scrubbing: boolean) {
		this.#scrubbing = scrubbing;
		this.#root.setScrubbing(scrubbing);
	}
}
