import { untrack } from "svelte";

import { callUser, type Scheduler } from "../../foundation/kernel/index.js";
import { Presence } from "../../foundation/presence/index.js";
import type { AvatarStore } from "./avatar-store.svelte.js";
import type { AvatarImageState, ImageLoadingStatus } from "./avatar-types.js";

/** The Avatar.Image props the store reads. */
export interface AvatarImageStoreProps {
	/** Whether the element stays mounted and loads in place, instead of loading off-screen first. */
	readonly keepMounted: boolean | undefined;
	/** Called with each new loading status. */
	readonly onLoadingStatusChange: ((status: ImageLoadingStatus) => void) | undefined;
	/**
	 * Whether the platform can load the image off-screen before it mounts the element. `true` by
	 * default. Without it the element is mounted while the image loads (it has to be, to load at
	 * all), stays once loaded, and is not mounted after an error.
	 */
	readonly preload?: boolean | undefined;
}

/** What an image is given once, when it is built. */
export interface AvatarImageStoreDeps {
	/** The avatar the image belongs to. */
	readonly root: AvatarStore;
	/** The platform's scheduler, which times the image's presence. */
	readonly scheduler: Scheduler;
}

/**
 * An avatar image's loading status and presence. By default the image loads off-screen and mounts
 * once it loaded; with `keepMounted` the rendered element loads in place and reports its own
 * status. The platform does the loading and calls `setSource` when the source changes, then
 * `setStatus` or `syncElementStatus`.
 */
export class AvatarImageStore {
	// 1. Inputs
	readonly #props: () => AvatarImageStoreProps;
	readonly #root: AvatarStore;

	// 2. Owned objects
	/** Mounted once the image loaded; animates out when it no longer is. */
	readonly presence: Presence;

	// 3. Public state. `$derived.by` because the inputs are assigned in the constructor, after these
	// initialisers.
	#status: ImageLoadingStatus = $state("idle");
	/** Whether the rendered element has reported its status once (`keepMounted`). */
	#elementSynced = false;
	/** Whether the element stays mounted and loads in place. */
	readonly keepMounted: boolean = $derived.by(() => this.#props().keepMounted ?? false);
	/** Whether the image loads off-screen first (the default), rather than in place. */
	readonly preloads: boolean = $derived.by(
		() => (this.#props().preload ?? true) && !this.keepMounted,
	);
	/**
	 * Whether the element stays rendered whatever the presence says: always with `keepMounted`;
	 * without `preload`, until the image loaded or failed, since the element is what loads it.
	 */
	readonly #held: boolean = $derived(
		this.keepMounted || (!this.preloads && (this.#status === "loading" || this.#status === "idle")),
	);
	/** Whether the element is rendered. */
	readonly mounted: boolean = $derived.by(() => this.#held || this.presence.mounted);
	/** The image's state. */
	readonly state: AvatarImageState = $derived.by(() => {
		const transitionStatus = this.presence.transitionStatus;
		return {
			imageLoadingStatus: this.#status,
			// A held element doesn't unmount, so an exit animation would play and then reverse once
			// the status clears: `data-loading` and `data-error` carry that state instead.
			transitionStatus: this.#held && transitionStatus === "ending" ? undefined : transitionStatus,
		};
	});
	/** Whether a held element is loading. */
	readonly loading: boolean = $derived(this.#held && this.#status === "loading");
	/** Whether a held element failed to load. */
	readonly error: boolean = $derived(this.#held && this.#status === "error");
	/**
	 * Whether a held element is hidden from assistive technology: until it loads, the fallback
	 * names the avatar.
	 */
	readonly hidden: boolean = $derived(this.#held && this.#status !== "loaded");

	/** Pure: reads no context. */
	constructor(props: () => AvatarImageStoreProps, deps: AvatarImageStoreDeps) {
		this.#props = props;
		this.#root = deps.root;
		this.presence = new Presence(() => ({ open: this.#status === "loaded" }), {
			scheduler: deps.scheduler,
		});
	}

	/** Where the image's load stands. */
	get imageLoadingStatus(): ImageLoadingStatus {
		return this.#status;
	}

	// 4. Intents
	/** The image's status changed: reports it to `onLoadingStatusChange`. */
	setStatus = (status: ImageLoadingStatus): void => {
		if (untrack(() => this.#status) === status) {
			return;
		}
		this.#status = status;
		callUser(this.#props().onLoadingStatusChange, status);
	};

	/**
	 * The image's source changed, or was read for the first time. Without a source there is
	 * nothing to load, so the status is `error`; with one a new load starts, so it is `loading`,
	 * unless the platform already knows how that load ended (`settled`, as for a cached image).
	 */
	setSource = (present: boolean, settled?: "loaded" | "error"): void => {
		this.setStatus(present ? (settled ?? "loading") : "error");
	};

	/**
	 * `keepMounted`: the rendered element's status, read when it attaches or its source changes.
	 * An element that already loaded when it first reports was painted before the store knew (a
	 * cached image, or one loaded before hydration), so it mounts without animating in.
	 */
	syncElementStatus = (status: ImageLoadingStatus): void => {
		const first = !this.#elementSynced;
		this.#elementSynced = true;
		if (status === "loaded" && first) {
			this.presence.mountShown();
		}
		this.setStatus(status);
	};

	// 5. Lifetime
	/** The presence's frames, and the image's claim on its avatar. Called once by Avatar.Image. */
	connect(): void {
		this.presence.connect();
		// The avatar reads this image's status while the image is mounted.
		$effect(() => this.#root.image.claim(this, this));
	}
}
