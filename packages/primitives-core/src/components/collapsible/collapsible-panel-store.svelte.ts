import { DEV } from "esm-env";
import { untrack } from "svelte";

import {
	CommittedValue,
	type PlatformTypes,
	type Scheduler,
	Timeout,
	warn,
	watch,
} from "../../foundation/kernel/index.js";
import type { TransitionStatus } from "../../foundation/presence/index.js";
import {
	AUTO_DIMENSIONS,
	hasSize,
	inMotion,
	isAuto,
	mergeSize,
	type PanelSizePhase,
	publishesSize,
	SIZE_WAIT_LIMIT,
	sizePhaseStep,
} from "./collapsible-rules.js";
import type { CollapsibleStore } from "./collapsible-store.svelte.js";
import type {
	CollapsiblePanelState,
	CollapsibleRootChangeEventDetails,
	PanelDimensions,
	PanelMotion,
} from "./collapsible-types.js";

/** The panel props the store reads (Collapsible.Panel's, Accordion.Panel's). */
export interface CollapsiblePanelStoreProps {
	/** Whether the panel stays in the document while closed. */
	readonly keepMounted: boolean | undefined;
	/** Whether the closed panel stays in the document for find-in-page, `hidden="until-found"`. */
	readonly hiddenUntilFound: boolean | undefined;
	/** The `id` prop: the panel's id, the generated one when unset or empty. */
	readonly id: string | null | undefined;
	/** The `keepMounted` the panel uses when it sets none (an accordion's root sets it for all). */
	readonly defaultKeepMounted?: boolean | undefined;
	/** The `hiddenUntilFound` the panel uses when it sets none. */
	readonly defaultHiddenUntilFound?: boolean | undefined;
}

/** What a panel is given once, when it is built. */
export interface CollapsiblePanelStoreDeps<T extends PlatformTypes> {
	/** The collapsible the panel belongs to. */
	readonly root: CollapsibleStore<T>;
	/** The platform's clock and frames, which time the wait for a size. */
	readonly scheduler: Scheduler;
	/**
	 * Whether the platform measures the panel in the update it is asked to. `true` by default. A
	 * platform whose measurements answer later passes `false`: the store then keeps the last size
	 * for the next open or close, and makes a phase with nothing kept wait for a size.
	 */
	readonly measuresAtOnce?: boolean | undefined;
	/**
	 * The development warning when `hiddenUntilFound` overrides the panel's own
	 * `keepMounted={false}`, naming the part. Collapsible.Panel's when not given.
	 */
	readonly keepMountedWarning?: string | undefined;
}

const KEEP_MOUNTED_WARNING =
	"The `keepMounted={false}` prop on `Collapsible.Panel` is ignored when `hiddenUntilFound` is enabled, since the panel must remain mounted while closed.";

/**
 * A collapsible panel: whether it renders or is hidden, its transition status and the size its
 * open and close animations run from. The platform tells it each size it measures and when a
 * motion ended; the store decides what the size is for and when the presence moves on.
 */
export class CollapsiblePanelStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => CollapsiblePanelStoreProps;
	readonly #root: CollapsibleStore<T>;
	readonly #scheduler: Scheduler;
	readonly #measuresAtOnce: boolean;
	readonly #keepMountedWarning: string;

	// 2. Owned objects
	/** Gives up waiting for a size. */
	readonly #sizeWait: Timeout;
	/** The size phase the last update settled on. */
	readonly #committed: CommittedValue<PanelSizePhase>;

	// 3. Public state
	/** Every size measured, merged. */
	#kept: PanelDimensions = $state.raw(AUTO_DIMENSIONS);
	/** Set by an open that has no motion: the panel shows `'idle'` while the root still starts. */
	#forceIdle = $state(false);
	/**
	 * A panel open on the first render doesn't play its keyframe mount animation (it would shift the
	 * server-rendered layout) until it has been closed once.
	 */
	#preventMountAnimation: boolean = $state(false);
	/** A `beforematch` reveal skips the next open's motion once. */
	#skipNextOpen = $state(false);

	// `$derived.by` because the inputs are assigned in the constructor, after these initialisers.
	/** A pure step from the committed phase to the current `open`, so it moves in the same update. */
	readonly #phase: PanelSizePhase = $derived.by(() =>
		sizePhaseStep(this.#committed.current, this.#root.open, this.#kept, this.#measuresAtOnce),
	);
	/** The status the panel shows instead of the root's, if any. A value-compared view of the phase. */
	readonly #shows: TransitionStatus | null = $derived.by(() => this.#phase.shows);

	/** Whether the panel stays in the document while closed. */
	readonly keepMounted: boolean = $derived.by(
		() => this.#props().keepMounted ?? this.#props().defaultKeepMounted ?? false,
	);
	/** Whether the closed panel stays in the document, hidden until find-in-page reveals it. */
	readonly hiddenUntilFound: boolean = $derived.by(
		() => this.#props().hiddenUntilFound ?? this.#props().defaultHiddenUntilFound ?? false,
	);
	/** The given id (an empty one counts as none). */
	readonly registeredId: string | undefined = $derived.by(() => this.#props().id || undefined);
	/** The panel's id: the given one, else the root's generated one. */
	readonly id: string = $derived.by(() => this.registeredId ?? this.#root.defaultPanelId);
	/** Closed and done animating out: hidden, if rendered at all. */
	readonly hidden: boolean = $derived.by(() => !this.#root.open && !this.#root.mounted);
	/** Whether the panel's element is rendered. */
	readonly shouldRender: boolean = $derived.by(
		() => this.keepMounted || this.hiddenUntilFound || this.#root.mounted || this.#root.open,
	);
	/** The root's status, unless the panel holds an open or a close back or an open has no motion. */
	readonly transitionStatus: TransitionStatus = $derived.by(
		() => this.#shows ?? (this.#forceIdle ? "idle" : this.#root.transitionStatus),
	);
	/** Whether the panel's keyframe open animation is turned off for this open. */
	readonly preventOpenAnimation: boolean = $derived.by(
		() => this.#root.open && this.#preventMountAnimation,
	);
	/** The size the size variables show. */
	readonly renderedDimensions: PanelDimensions = $derived.by(() => this.#phase.size);
	/** Whether an open or a close waits for the platform to measure the panel. */
	readonly needsSize: boolean = $derived.by(() => this.#phase.waiting);
	/**
	 * The motion that may be running now, replaced in every update that changes the shown status or
	 * the published size; `null` while nothing can move (closed, settled open, waiting for a size,
	 * an open's `'starting'` frame, a close before `'ending'`).
	 */
	readonly motion: PanelMotion | null = $derived.by(() => {
		const status = this.transitionStatus;
		const size = this.renderedDimensions;
		return inMotion(this.#root.open, this.#root.mounted, status, size, this.needsSize)
			? { status, size }
			: null;
	});
	/** Collapsible.Panel's state: the root's, with the panel's transition status. */
	readonly state: CollapsiblePanelState = $derived.by(() => ({
		...this.#root.state,
		transitionStatus: this.transitionStatus,
	}));

	/** Pure: reads no context. `props` is called inside the deriveds, so each prop stays reactive. */
	constructor(props: () => CollapsiblePanelStoreProps, deps: CollapsiblePanelStoreDeps<T>) {
		this.#props = props;
		this.#root = deps.root;
		this.#scheduler = deps.scheduler;
		this.#measuresAtOnce = deps.measuresAtOnce ?? true;
		this.#keepMountedWarning = deps.keepMountedWarning ?? KEEP_MOUNTED_WARNING;
		this.#sizeWait = new Timeout(deps.scheduler);
		const open = untrack(() => deps.root.open);
		this.#preventMountAnimation = open;
		this.#committed = new CommittedValue<PanelSizePhase>({
			initial: { open, size: AUTO_DIMENSIONS, waiting: false, shows: null, finishes: false },
		});
	}

	/** The collapsible the panel belongs to. */
	get root(): CollapsibleStore<T> {
		return this.#root;
	}

	/** Every size measured so far, merged: what a close can start from when nothing is published. */
	get lastSize(): PanelDimensions {
		return this.#kept;
	}

	/** Whether the open that is starting skips its motion (a find-in-page reveal). */
	get skipsOpenMotion(): boolean {
		return this.#skipNextOpen;
	}

	// 4. Intents
	/**
	 * A size the platform measured: height, width or both, merged into the kept size. Published
	 * while an open is unsettled or a close runs (once `'ending'` shows, only if nothing is
	 * published), else only kept. An empty size at `'ending'` finishes the close at once; a size an
	 * open or close waits for ends the wait.
	 */
	sizeMeasured = (size: Partial<PanelDimensions>): void =>
		untrack(() => {
			const kept = mergeSize(this.#kept, size);
			this.#kept = kept;
			const status = this.transitionStatus;
			if (status === "ending" && !hasSize(size)) {
				this.#root.presence.complete();
				return;
			}
			const root = this.#root;
			if (this.#phase.waiting) {
				// A close goes on showing the panel as it stands for a frame (see `connect()`).
				this.#commit(
					root.open ? { size: kept, waiting: false, shows: null } : { size: kept, waiting: false },
				);
				return;
			}
			if (publishesSize(root.open, root.mounted, status, this.#phase.size)) {
				this.#commit({ size: kept });
			}
		});

	/**
	 * The motion the platform was handed ended, or none started. Ignored unless it is the current
	 * one. Open: the size goes back to `auto` (content can grow). Closing: the panel unmounts.
	 */
	motionSettled = (motion: PanelMotion | null): void =>
		untrack(() => {
			if (motion === null || motion !== this.motion) {
				return;
			}
			if (this.#root.open) {
				this.#commit({ size: AUTO_DIMENSIONS });
			} else {
				this.#finishClose();
			}
		});

	/**
	 * The phase that begins has no motion, as a platform that reads how the panel animates knows
	 * beforehand. An open shows `'idle'` at once (its size stays until its motion settles); a close
	 * finishes at once.
	 */
	skipMotion = (): void =>
		untrack(() => {
			const root = this.#root;
			if (root.open) {
				if (root.transitionStatus === "starting") {
					this.#forceIdle = true;
					this.#skipNextOpen = false;
				}
				return;
			}
			if (root.mounted) {
				this.#finishClose();
			}
		});

	/**
	 * Find-in-page revealed the closed panel: opens it, skipping that open's motion. Returns `false`
	 * when `onOpenChange` canceled: the panel must be hidden again and the next open keeps its motion.
	 */
	revealForMatch = (details: CollapsibleRootChangeEventDetails<T>): boolean => {
		this.#skipNextOpen = true;
		this.#root.setOpen(true, details);
		if (details.isCanceled) {
			this.#skipNextOpen = false;
			return false;
		}
		return true;
	};

	/**
	 * A reveal's open may never arrive (a controlled owner ignored it). Returns whether the panel
	 * goes back to hidden: only while still closed. An unused motion skip is dropped then.
	 */
	dropReveal = (skippedMotion: boolean): boolean => {
		if (untrack(() => this.#root.open)) {
			return false;
		}
		if (skippedMotion) {
			this.#skipNextOpen = false;
		}
		return true;
	};

	/** Unmounts (unless reopened meanwhile) and drops the published size. */
	#finishClose(): void {
		if (this.#root.presence.complete()) {
			this.#commit({ size: AUTO_DIMENSIONS, waiting: false, shows: null });
		}
	}

	#commit(changes: Partial<PanelSizePhase>): void {
		this.#committed.commit({ ...untrack(() => this.#phase), ...changes });
	}

	// 5. Lifetime
	/**
	 * Commits each size phase, waits for a size, ends a forced `'idle'` once the root's own start
	 * is over and the one-shot mount-animation suppression once the panel closes, registers the
	 * panel's id for the trigger's `aria-controls`, and warns in development. Called once by the
	 * component's Panel part.
	 */
	connect(): void {
		// The size phase follows `open`; a close of an open never shown finishes as it is committed.
		watch.pre(
			() => this.#phase,
			(phase) => {
				this.#committed.commit(phase);
				if (phase.finishes) {
					this.#root.presence.complete();
					this.#committed.commit({ ...phase, shows: null, finishes: false });
				}
			},
		);
		// Each wait for a size gives up after a while: an open goes on at `auto`, a close finishes.
		watch(
			() => (this.needsSize ? this.#phase : null),
			(waiting) => {
				if (!waiting) {
					return;
				}
				this.#sizeWait.start(SIZE_WAIT_LIMIT, () => {
					if (this.#phase !== waiting) {
						return;
					}
					if (waiting.open) {
						this.#commit({ waiting: false, shows: null });
					} else {
						this.#finishClose();
					}
				});
				return this.#sizeWait.clear;
			},
			{ lazy: true },
		);
		// A close that waited shows `'ending'` a frame after its size is published, not with it.
		watch(
			() => (!this.needsSize && this.#shows !== null ? this.#phase : null),
			(held) => {
				if (!held) {
					return;
				}
				return this.#scheduler.frame(() => {
					if (untrack(() => this.#phase) === held) {
						this.#commit({ shows: null });
					}
				});
			},
			{ lazy: true },
		);
		// Without measuring at once, a close from an empty kept size has nothing to animate: it
		// finishes as it reaches `'ending'`.
		watch(
			() =>
				!this.#measuresAtOnce &&
				this.transitionStatus === "ending" &&
				!isAuto(this.renderedDimensions) &&
				!hasSize(this.renderedDimensions),
			(empty) => {
				if (empty) {
					this.#finishClose();
				}
			},
			{ lazy: true },
		);
		// A close ends the one-shot suppression of the mount animation.
		watch(
			() => this.#root.open,
			(open) => {
				if (!open) {
					this.#preventMountAnimation = false;
				}
			},
			{ lazy: true },
		);
		// The root's own start ends a forced `'idle'`.
		watch(
			() => this.#root.transitionStatus,
			(status) => {
				if (status !== "starting") {
					this.#forceIdle = false;
				}
			},
			{ lazy: true },
		);
		if (DEV) {
			// Warns while `hiddenUntilFound` overrides the panel's own `keepMounted={false}`.
			watch([() => this.hiddenUntilFound, () => this.#props().keepMounted], ([hidden, keep]) => {
				if (hidden && keep === false) {
					warn(this.#keepMountedWarning);
				}
			});
		}
		// The root names this panel's id until the panel goes away.
		$effect(() => {
			const id = this.registeredId;
			return untrack(() => this.#root.registerPanel(id));
		});
	}
}
