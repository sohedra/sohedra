import { untrack } from "svelte";

import type { PlatformTypes, Scheduler } from "../../foundation/kernel/index.js";
import type { PositionerStore } from "../../foundation/position/index.js";
import { Presence } from "../../foundation/presence/index.js";
import type { SelectStore } from "./select-store.svelte.js";
import type { SelectScrollArrowState } from "./select-types.js";

/** What a scroll arrow is given once. */
export interface SelectScrollArrowStoreDeps<T extends PlatformTypes> {
	/** The select the arrow scrolls. */
	readonly select: SelectStore<T>;
	/** The Positioner the arrow sits in. */
	readonly positioner: PositionerStore<T>;
	/** Which way the arrow scrolls. */
	readonly direction: "up" | "down";
	/** The platform's scheduler, which times the arrow's exit. */
	readonly scheduler: Scheduler;
}

/**
 * A scroll arrow's state: visible while its select can scroll that way (never for touch, as the
 * arrows are hover-only), with its presence while it animates out.
 */
export class SelectScrollArrowStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #select: SelectStore<T>;
	readonly #positioner: PositionerStore<T>;
	/** Which way the arrow scrolls. */
	readonly direction: "up" | "down";

	// 2. Owned objects
	/** Whether the arrow is mounted and where its transition is. */
	readonly presence: Presence;

	// 3. State. `$derived.by` because the inputs are assigned in the constructor.
	/** Whether the arrow shows: the list can scroll its way, and the popup wasn't opened by touch. */
	readonly visible: boolean = $derived.by(
		() =>
			(this.direction === "up"
				? this.#select.scrollArrows.upVisible
				: this.#select.scrollArrows.downVisible) && this.#select.popup.openMethod !== "touch",
	);
	/** The scroll arrow parts' state. */
	readonly state: SelectScrollArrowState = $derived.by(() => ({
		direction: this.direction,
		visible: this.visible,
		side: this.#select.renderedSide(this.#positioner.side),
		transitionStatus: this.presence.transitionStatus,
	}));

	/** Pure: reads no context. */
	constructor(deps: SelectScrollArrowStoreDeps<T>) {
		this.#select = deps.select;
		this.#positioner = deps.positioner;
		this.direction = deps.direction;
		this.presence = new Presence(() => ({ open: this.visible }), { scheduler: deps.scheduler });
	}

	// 5. Lifetime
	/** The presence, and the arrow's registration with its select. Called once by its part. */
	connect(): void {
		this.presence.connect();
		// The select knows scroll arrows are rendered (its list hides its scrollbar then).
		$effect(() => untrack(() => this.#select.scrollArrows.register()));
	}
}
