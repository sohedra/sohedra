// The pure rules of moving through a collection's items: which items a step skips, where a step
// lands, and which keys move along a list, open or close a nested one, or type a character.
import type { KeyInput } from "../kernel/index.js";
import type { NavigableList } from "./collection-types.js";

/**
 * Indices navigation must treat as disabled, decided by the component: a list of them, or a
 * predicate. Given one, items disabled only through `aria-disabled` stay reachable.
 */
export type DisabledIndices = readonly number[] | ((index: number) => boolean);

/** Whether `index` is outside a list of `size` items. */
export function isIndexOutOfBounds(size: number, index: number): boolean {
	return index < 0 || index >= size;
}

/**
 * Whether navigation skips the item at `index`: explicitly disabled, hidden, natively disabled,
 * or, when the component gives no `disabledIndices`, disabled through `aria-disabled`.
 */
export function isIndexDisabled(
	list: NavigableList,
	index: number,
	disabledIndices?: DisabledIndices,
): boolean {
	const explicit =
		typeof disabledIndices === "function"
			? disabledIndices(index)
			: (disabledIndices?.indexOf(index) ?? -1) !== -1;
	if (explicit) {
		return true;
	}
	const info = list.facts(index);
	if (!info) {
		return false;
	}
	if (info.hidden || info.nativelyDisabled) {
		return true;
	}
	return !disabledIndices && info.disabled;
}

/** The first index past `start` (backward when `decrement`) that isn't disabled. */
export function findNonDisabledIndex(
	list: NavigableList,
	start: number,
	decrement: boolean,
	disabledIndices?: DisabledIndices,
): number {
	let index = start;
	do {
		index += decrement ? -1 : 1;
	} while (index >= 0 && index <= list.size - 1 && isIndexDisabled(list, index, disabledIndices));
	return index;
}

/** The first navigable index. */
export function getMinIndex(list: NavigableList, disabledIndices?: DisabledIndices): number {
	return findNonDisabledIndex(list, -1, false, disabledIndices);
}

/** The last navigable index. */
export function getMaxIndex(list: NavigableList, disabledIndices?: DisabledIndices): number {
	return findNonDisabledIndex(list, list.size, true, disabledIndices);
}

/**
 * The index one arrow step moves to from `current` without wrapping, clamped to the navigable
 * ends, or `-1` when the list has none.
 */
export function getNextIndex(
	list: NavigableList,
	current: number,
	decrement: boolean,
	disabledIndices: DisabledIndices | undefined,
): number {
	const step = findNonDisabledIndex(list, current, decrement, disabledIndices);
	const index = decrement
		? Math.max(getMinIndex(list, disabledIndices), step)
		: Math.min(getMaxIndex(list, disabledIndices), step);
	return isIndexOutOfBounds(list.size, index) ? -1 : index;
}

/** How a step moves: backward or forward, and whether it wraps around the ends. */
export interface ListStepOptions {
	/** Whether the step moves toward the start. */
	readonly decrement: boolean;
	/** Whether a step past an end wraps to the other end. @default false */
	readonly loop?: boolean | undefined;
	/**
	 * With `loop`, whether a step past an end leaves the list (`-1`) before it wraps; a step from
	 * outside the list enters it at the far end. @default false
	 */
	readonly allowEscape?: boolean | undefined;
	/** The indices the step skips, decided by the component. */
	readonly disabledIndices?: DisabledIndices | undefined;
}

/**
 * The index one arrow step moves to from `current`: clamped to the navigable ends, or, with
 * `loop`, wrapped to the other end from an end (or from outside the list), or off the list with
 * `allowEscape`. `-1` when the list has
 * no navigable item.
 */
export function stepIndex(list: NavigableList, current: number, options: ListStepOptions): number {
	const { decrement, loop, allowEscape, disabledIndices } = options;
	if (loop) {
		const minIndex = getMinIndex(list, disabledIndices);
		const maxIndex = getMaxIndex(list, disabledIndices);
		if (decrement ? current <= minIndex : current >= maxIndex) {
			// Escaping is only possible from inside the list.
			if (allowEscape && current !== (decrement ? -1 : list.size)) {
				return -1;
			}
			const index = decrement ? maxIndex : minIndex;
			return isIndexOutOfBounds(list.size, index) ? -1 : index;
		}
	}
	return getNextIndex(list, current, decrement, disabledIndices);
}

/** The axes a list's arrows move along. */
export type ListOrientation = "vertical" | "horizontal" | "both";

// Whether a key matches the list's axes: the vertical match, the horizontal one, or either.
function onAxis(orientation: ListOrientation, vertical: boolean, horizontal: boolean): boolean {
	if (orientation === "vertical") {
		return vertical;
	}
	return orientation === "horizontal" ? horizontal : vertical || horizontal;
}

/** Whether `key` moves along a list of `orientation`. */
export function isMainAxisKey(key: string, orientation: ListOrientation): boolean {
	const vertical = key === "ArrowUp" || key === "ArrowDown";
	const horizontal = key === "ArrowLeft" || key === "ArrowRight";
	return onAxis(orientation, vertical, horizontal);
}

/**
 * Whether `key` moves toward the end of a list of `orientation` (and the keys that open a list at
 * its start). Right moves toward the end, Left in right-to-left text.
 */
export function isMainAxisToEndKey(
	key: string,
	orientation: ListOrientation,
	rtl: boolean,
): boolean {
	const horizontal = key === (rtl ? "ArrowLeft" : "ArrowRight");
	const opens = key === "Enter" || key === " " || key === "";
	return onAxis(orientation, key === "ArrowDown", horizontal) || opens;
}

/** Whether `key` opens a nested list from its trigger in a parent list of `orientation`. */
export function isCrossAxisOpenKey(
	key: string,
	orientation: ListOrientation,
	rtl: boolean,
): boolean {
	return onAxis(orientation, key === (rtl ? "ArrowLeft" : "ArrowRight"), key === "ArrowDown");
}

/**
 * Whether `key` closes a nested list of `orientation` back to its trigger: the arrow away from
 * where it opened, or Escape for a list on both axes, which has no free arrow.
 */
export function isCrossAxisCloseKey(
	key: string,
	orientation: ListOrientation,
	rtl: boolean,
): boolean {
	if (orientation === "both") {
		return key === "Escape";
	}
	return onAxis(orientation, key === (rtl ? "ArrowRight" : "ArrowLeft"), key === "ArrowUp");
}

/** Whether `key` moves along a vertical list. */
export function isVerticalKey(key: string): boolean {
	return key === "ArrowUp" || key === "ArrowDown";
}

/** Whether `key` moves toward a vertical list's end (and the keys that open it at its start). */
export function isToEndKey(key: string): boolean {
	return key === "ArrowDown" || key === "Enter" || key === " " || key === "";
}

/** Whether `input` is a printable character typeahead reads (no modifier held). */
export function isCharacterKey(input: KeyInput): boolean {
	return input.key.length === 1 && !input.ctrlKey && !input.metaKey && !input.altKey;
}
