// The pure rules of moving through a collection's items: which items a step skips, where a step
// lands, and which keys move along a vertical list or type a character.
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
