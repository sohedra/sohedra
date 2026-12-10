// The pure rules of a collapsible panel's size: what it publishes, waits for and animates from.
import type { TransitionStatus } from "../../foundation/presence/index.js";
import type { PanelDimensions } from "./collapsible-types.js";

/** A panel's size while it is `auto`. */
export const AUTO_DIMENSIONS: PanelDimensions = { height: undefined, width: undefined };

/**
 * How long an open or a close waits for a size, on a platform that measures later, before it goes
 * on without one.
 */
export const SIZE_WAIT_LIMIT = 250;

/** Whether a size has something to animate from: an axis above 0. */
export function hasSize(dimensions: Partial<PanelDimensions>): boolean {
	return (dimensions.height ?? 0) > 0 || (dimensions.width ?? 0) > 0;
}

/** Whether a size is `auto` on both axes: nothing measured, or nothing published. */
export function isAuto(dimensions: PanelDimensions): boolean {
	return dimensions.height === undefined && dimensions.width === undefined;
}

/**
 * A measured size merged into the kept one: each axis it has replaces the kept axis. Returns
 * `kept` itself when nothing changes, so the same size told again replaces nothing.
 */
export function mergeSize(
	kept: PanelDimensions,
	measured: Partial<PanelDimensions>,
): PanelDimensions {
	const height = measured.height ?? kept.height;
	const width = measured.width ?? kept.width;
	return height === kept.height && width === kept.width ? kept : { height, width };
}

/** Where a panel's size stands for the current open or close. */
export interface PanelSizePhase {
	/** The `open` this phase belongs to. */
	readonly open: boolean;
	/** The size the size variables show. */
	readonly size: PanelDimensions;
	/** Whether the open or close waits for a size before it can animate. */
	readonly waiting: boolean;
	/** The status the panel shows instead of the root's, while it holds an open or a close back. */
	readonly shows: TransitionStatus | null;
	/** Whether the presence completes as this phase begins: a close of an open never shown. */
	readonly finishes: boolean;
}

/**
 * The phase a panel's size moves to when `open` changes from the committed phase's. Pure: it
 * returns `committed` itself while `open` hasn't changed, so a commit of its result is a fixed
 * point.
 *
 * A platform that measures in the update it is asked keeps what is published; it measures each
 * phase itself. Otherwise the kept size is used at once: an open publishes it unless it is empty,
 * a close publishes any. With nothing to publish, the phase waits for a size: an open shows
 * `'starting'` meanwhile, a close the panel as it stands. A close of an open that still waits was
 * never shown, so it finishes at once.
 */
export function sizePhaseStep(
	committed: PanelSizePhase,
	open: boolean,
	kept: PanelDimensions,
	measuresAtOnce: boolean,
): PanelSizePhase {
	if (open === committed.open) {
		return committed;
	}
	if (measuresAtOnce) {
		return { ...committed, open };
	}
	const shown: PanelSizePhase = { open, size: kept, waiting: false, shows: null, finishes: false };
	if (open) {
		return hasSize(kept)
			? shown
			: { open, size: AUTO_DIMENSIONS, waiting: true, shows: "starting", finishes: false };
	}
	if (committed.waiting) {
		return { open, size: AUTO_DIMENSIONS, waiting: false, shows: "starting", finishes: true };
	}
	return isAuto(kept)
		? { open, size: committed.size, waiting: true, shows: "idle", finishes: false }
		: shown;
}

/**
 * Whether a measured size is published, or only kept: an open publishes until it settled (shown
 * `'idle'` at `auto`); a close publishes, but once `'ending'` shows only while nothing is published
 * yet, since the ending style owns the size then.
 */
export function publishesSize(
	open: boolean,
	mounted: boolean,
	status: TransitionStatus,
	published: PanelDimensions,
): boolean {
	if (open) {
		return !(status === "idle" && isAuto(published));
	}
	return mounted && (status !== "ending" || isAuto(published));
}

/**
 * Whether something may be animating now: an open past its `'starting'` frame that hasn't settled,
 * or a close that shows `'ending'`. Never while waiting for a size.
 */
export function inMotion(
	open: boolean,
	mounted: boolean,
	status: TransitionStatus,
	published: PanelDimensions,
	waiting: boolean,
): boolean {
	if (waiting) {
		return false;
	}
	if (open) {
		return status !== "starting" && !(status === "idle" && isAuto(published));
	}
	return mounted && status === "ending";
}

/**
 * A trigger's state: its collapsible's (or its accordion item's), with the trigger's own
 * `disabled`, which counts as well as the one it sits in.
 */
export function collapsibleTriggerState<State extends { readonly disabled: boolean }>(
	state: State,
	disabled: boolean,
): State {
	return state.disabled === disabled ? state : { ...state, disabled };
}
