// The group's value after one toggle asks to become pressed or not.

/**
 * The group's value after the toggle with `value` asks to become pressed or not: the pressed
 * value replaced by it (or none) when one toggle can be pressed, else `value` added or removed.
 * A new array, which the group writes and hands to its callback.
 */
export function getNextGroupValue<Value extends string>(
	groupValue: readonly Value[],
	value: Value,
	nextPressed: boolean,
	multiple: boolean,
): Value[] {
	if (!multiple) {
		return nextPressed ? [value] : [];
	}
	const next = groupValue.slice();
	if (nextPressed) {
		next.push(value);
	} else {
		next.splice(groupValue.indexOf(value), 1);
	}
	return next;
}
