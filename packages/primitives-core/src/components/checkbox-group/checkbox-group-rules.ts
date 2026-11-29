// The pure decisions of a checkbox group: how two values compare, whether the value changed since
// the parent checkbox proposed it, and what a press on the parent checkbox selects.

/** Where a parent checkbox is in its press cycle: all, none, or the user's own selection. */
export type ParentStatus = "on" | "off" | "mixed";

const NONE: readonly unknown[] = [];

/** Whether two values hold the same items in the same order; a value that isn't an array is empty. */
export function sameItems(a: unknown, b: unknown): boolean {
	const left: readonly unknown[] = Array.isArray(a) ? a : NONE;
	const right: readonly unknown[] = Array.isArray(b) ? b : NONE;
	return left.length === right.length && left.every((item, index) => item === right[index]);
}

/**
 * Whether `value` holds other items than the parent checkbox's last proposal, in any order: the
 * app changed it since, so the parent's cycle starts again from it.
 */
export function changedSinceProposal(
	value: readonly string[],
	proposal: readonly string[],
): boolean {
	const proposed = new Set(proposal);
	return value.length !== proposal.length || value.some((item) => !proposed.has(item));
}

/**
 * What a press on the parent checkbox selects, and the status the cycle moves to. While the user's
 * own selection is all or none of what can be ticked, a press toggles between all and none (the
 * status stays); otherwise it cycles through all, none and the user's selection. A disabled child
 * keeps its state: "all" leaves an unticked one out, "none" keeps a ticked one.
 */
export function parentPress(
	allValues: readonly string[],
	selection: readonly string[],
	value: readonly string[],
	status: ParentStatus,
	isDisabled: (value: string) => boolean,
): { value: string[]; status: ParentStatus } {
	// None except the disabled ones that are checked, which can't be changed.
	const none = allValues.filter((v) => isDisabled(v) && selection.includes(v));
	// All that can be: the enabled ones, and the disabled ones that are checked.
	const all = allValues.filter((v) => !isDisabled(v) || selection.includes(v));

	if (selection.length === all.length || selection.length === 0) {
		return { value: value.length === all.length ? none : all, status };
	}
	if (status === "mixed") {
		return { value: all, status: "on" };
	}
	if (status === "on") {
		return { value: none, status: "off" };
	}
	return { value: selection.slice(), status: "mixed" };
}
