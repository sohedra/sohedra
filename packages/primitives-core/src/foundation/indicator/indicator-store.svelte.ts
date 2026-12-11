import { Presence, type TransitionStatus } from "../presence/index.js";
import type { IndicatorStoreProps, IndicatorStoreDeps } from "./indicator-types.js";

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

	// 3. State. `$derived.by` because the inputs are assigned in the constructor.
	/** Whether the indicator shows. */
	readonly shown: boolean = $derived.by(() => this.#props().shown);
	/** Whether the indicator's element is in the document, unless `keepMounted` keeps it there. */
	readonly mounted: boolean = $derived.by(() =>
		this.#waitsForExit ? this.presence.mounted : this.shown,
	);
	/** Where the indicator's enter or exit transition is. */
	get transitionStatus(): TransitionStatus {
		return this.presence.transitionStatus;
	}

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
