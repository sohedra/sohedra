/** A value as a hidden input submits it: strings as they are, none as `""`, else as JSON. */
export function serializeValue(value: unknown): string {
	if (value == null) {
		return "";
	}
	if (typeof value === "string") {
		return value;
	}
	try {
		return JSON.stringify(value);
	} catch {
		// A value JSON can't hold (a cycle, a bigint) submits as its own text.
		// oxlint-disable-next-line typescript/no-base-to-string -- its `toString()` is all it has
		return String(value);
	}
}
