// The pure decisions of a checkbox group: how two values compare, when the parent checkbox's cycle
// starts again, and what a press on the parent checkbox selects.

const NONE: readonly unknown[] = [];

/** Whether two values hold the same items in the same order; a value that isn't an array is empty. */
export function sameItems(a: unknown, b: unknown): boolean {
	const left: readonly unknown[] = Array.isArray(a) ? a : NONE;
	const right: readonly unknown[] = Array.isArray(b) ? b : NONE;
	return left.length === right.length && left.every((item, index) => item === right[index]);
}

/** Whether two values hold the same items, in any order. */
export function sameValues(a: readonly string[], b: readonly string[]): boolean {
	return a === b || (a.length === b.length && a.every((item) => b.includes(item)));
}

/** The last change the group made through its parent checkbox or a child, which the cycle reads. */
export interface CheckboxGroupLastChange {
	/** The value the change proposed. */
	readonly proposed: readonly string[];
	/** The mixed selection the parent returns to: empty once it holds every value. */
	readonly mixed: readonly string[];
	/** The value a parent press changed from; `undefined` for a child's change. */
	readonly from: readonly string[] | undefined;
	/** The value once the change landed, which the app may have stored differently or not yet. */
	readonly stored: readonly string[];
}

/**
 * Whether a parent press starts the cycle again from `value`: nothing was changed yet, the value
 * was set from outside (it is neither what the last change stored nor what it proposed), or the
 * parent is forced mixed (its own `indeterminate`, as a nested group's) while the group isn't.
 */
export function parentCycleRestarts(
	value: readonly string[],
	lastChange: CheckboxGroupLastChange | null,
	forcedMixed: boolean,
): boolean {
	return (
		lastChange === null ||
		forcedMixed ||
		(!sameValues(value, lastChange.stored) && !sameValues(value, lastChange.proposed))
	);
}

/**
 * What a press on the parent checkbox selects, and the mixed selection the cycle keeps. Enabled
 * children go from the last proposal to all, then none, then the mixed selection (all again when
 * there is none); disabled ones keep their state. A parent change the app kept as it was is
 * proposed again. The mixed selection comes back in its own order, as a new array.
 */
export function parentPress(
	allValues: readonly string[],
	value: readonly string[],
	lastChange: CheckboxGroupLastChange | null,
	isDisabled: (value: string) => boolean,
): { value: string[]; mixed: readonly string[] } {
	const mixed = lastChange?.mixed ?? value;
	const proposed =
		lastChange && (!lastChange.from || !sameValues(value, lastChange.from))
			? lastChange.proposed
			: value;
	const isProposed = (item: string) => proposed.includes(item);
	const isMixed = (item: string) => mixed.includes(item);
	const enabled = allValues.filter((item) => !isDisabled(item));
	const allChecked = enabled.every(isProposed);
	const restoreMixed = !allChecked && !enabled.some(isProposed) && enabled.some(isMixed);

	const next = allValues.filter((item) =>
		isDisabled(item) ? value.includes(item) : !allChecked && (!restoreMixed || isMixed(item)),
	);
	return {
		value: next.length === mixed.length && next.every(isMixed) ? mixed.slice() : next,
		mixed,
	};
}
