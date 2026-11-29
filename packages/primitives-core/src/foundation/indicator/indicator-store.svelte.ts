import type { Scheduler } from "../kernel/index.js";
import { Presence, type TransitionStatus } from "../presence/index.js";

/** What an indicator reads of its part. */
export interface IndicatorStoreProps {
	/** Whether the indicator shows: its item is selected, its control checked. */
	readonly shown: boolean;
}

/** What an indicator is given once. */
export interface IndicatorStoreDeps {
	/** The platform's scheduler, which times the exit. */
	readonly scheduler: Scheduler;
	/**
	 * Whether a hiding indicator stays mounted until its exit animations finish (a checkbox's), or
	 * unmounts at once (a list item's).
	 * @default false
	 */
	readonly waitsForExit?: boolean | undefined;
}

/**
 * Whether an indicator shows, and its presence while it animates out before it unmounts. Each
 * member's indicator part builds one and renders its own state from it.
 */
export class IndicatorStore {
	// 1. Inputs
	readonly #props: () => IndicatorStoreProps;
	readonly #waitsForExit: boolean;

	// 2. Owned objects
	/** Whether the indicator is mounted and where its transition is. */
	readonly presence: Presence;

	// 3. Public state. `$derived.by` because the inputs are assigned in the constructor.
	/** Whether the indicator shows. */
	readonly shown: boolean = $derived.by(() => this.#props().shown);
	/** Whether the indicator's element is in the document, unless `keepMounted` keeps it there. */
	readonly mounted: boolean = $derived.by(() =>
		this.#waitsForExit ? this.presence.mounted : this.shown,
	);
	/** Where the indicator's enter or exit transition is. */
	readonly transitionStatus: TransitionStatus = $derived.by(() => this.presence.transitionStatus);

	/** Pure: reads no context. */
	constructor(props: () => IndicatorStoreProps, deps: IndicatorStoreDeps) {
		this.#props = props;
		this.#waitsForExit = deps.waitsForExit ?? false;
		this.presence = new Presence(() => ({ open: this.shown }), { scheduler: deps.scheduler });
	}

	// 5. Lifetime
	/** Starts the presence. Called once by the indicator part. */
	connect(): void {
		this.presence.connect();
	}
}
