// The objects a WeakMap holds a private field for, as SWC lowers one by default: an entry of a
// WeakMap keyed by the instance, whose value is the field's `{ writable, value }`. Imported first,
// so it sees every class the page makes.
const fieldHolders = [];

const set = WeakMap.prototype.set;
WeakMap.prototype.set = function (key, value) {
	if (typeof value === "object" && value !== null && "writable" in value) fieldHolders.push(key);
	return set.call(this, key, value);
};

/** Whether instances of `Class` alone, and some, have had private fields in a WeakMap. */
export const onlyHeldBy = (Class) =>
	fieldHolders.length > 0 && fieldHolders.every((holder) => holder instanceof Class);
