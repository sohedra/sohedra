import { type Scheduler, Timeout, watch } from "../../foundation/kernel/index.js";
import type { AvatarStore } from "./avatar-store.svelte.js";
import type { AvatarFallbackState } from "./avatar-types.js";

/** The Avatar.Fallback props the store reads. */
export interface AvatarFallbackStoreProps {
	/** How long to wait before showing the fallback, in milliseconds; none when absent. */
	readonly delay: number | undefined;
}

/** What a fallback is given once, when it is built. */
export interface AvatarFallbackStoreDeps {
	/** The avatar the fallback belongs to. */
	readonly root: AvatarStore;
	/** The platform's scheduler, which times the delay. */
	readonly scheduler: Scheduler;
}

/** Whether an avatar shows its fallback: while the image hasn't loaded, after an optional delay. */
export class AvatarFallbackStore {
	// 1. Inputs
	readonly #props: () => AvatarFallbackStoreProps;
	readonly #root: AvatarStore;

	// 2. Owned objects
	readonly #timeout: Timeout;

	// 3. Public state. `$derived.by` because the inputs are assigned in the constructor, after these
	// initialisers.
	/** Whether the delay has passed. Once passed, it stays passed. */
	#delayPassed: boolean = $state(false);
	/** How long the fallback waits before it shows, in milliseconds. */
	readonly delay: number = $derived.by(() => this.#props().delay ?? 0);
	/** Whether the fallback is rendered. */
	readonly mounted: boolean = $derived.by(
		() => this.#root.imageLoadingStatus !== "loaded" && (this.delay === 0 || this.#delayPassed),
	);
	/** The fallback's state. */
	readonly state: AvatarFallbackState = $derived.by(() => ({
		imageLoadingStatus: this.#root.imageLoadingStatus,
	}));

	/** Pure: reads no context. */
	constructor(props: () => AvatarFallbackStoreProps, deps: AvatarFallbackStoreDeps) {
		this.#props = props;
		this.#root = deps.root;
		this.#timeout = new Timeout(deps.scheduler);
	}

	// 5. Lifetime
	/**
	 * Waits out a positive delay. Without one the fallback shows at once and stays shown, so a later
	 * delay doesn't hide a fallback that is already visible. Called once by Avatar.Fallback.
	 */
	connect(): void {
		// The delay's timer follows the `delay` prop, and stops with the fallback.
		watch(
			() => this.delay,
			(delay) => {
				if (delay > 0) {
					this.#timeout.start(delay, () => {
						this.#delayPassed = true;
					});
				} else {
					this.#delayPassed = true;
				}
				return this.#timeout.clear;
			},
		);
	}
}
