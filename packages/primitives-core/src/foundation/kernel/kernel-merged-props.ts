import type {
	MergedProps,
	PropHandler,
	PropsMergeInput,
	PropsMergeOptions,
	SohedraEvent,
} from "./kernel-types.js";

/** Adds `preventSohedraHandler()` to an event, for handlers that call user handlers themselves. */
export function makeEventPreventable<E extends object>(event: E): SohedraEvent<E> {
	const preventable = event as SohedraEvent<E> & { sohedraHandlerPrevented?: boolean };
	preventable.preventSohedraHandler = () => {
		preventable.sohedraHandlerPrevented = true;
	};
	return preventable;
}

/**
 * How a platform merges props, left to right: the rightmost plain prop wins; handlers chain
 * rightmost first (`event.preventSohedraHandler()` skips the rest); `class` becomes `[theirs,
 * ours]`, `style` strings join; every attachment stays; a function source replaces the merge.
 */
export function createPropsMerge<P extends MergedProps>({
	isHandlerName,
	isEvent,
}: PropsMergeOptions): (props: readonly PropsMergeInput<P>[]) => P {
	const isHandler = (key: string, value: unknown): value is PropHandler | null | undefined =>
		(typeof value === "function" || value == null) && isHandlerName(key);

	function first(input: PropsMergeInput<P>): P {
		if (typeof input === "function") {
			// Handlers a function source returns keep their own semantics.
			// Boundary: a source sees no props yet, and every prop of a merge is optional.
			return { ...input({} as P) };
		}
		const copied: MergedProps = { ...input };
		for (const key in copied) {
			const value = copied[key];
			if (isHandler(key, value)) {
				copied[key] = preventable(value);
			}
		}
		return copied as P;
	}

	function mergeInto(merged: P, input: PropsMergeInput<P>): P {
		if (typeof input === "function") {
			return input(merged);
		}
		if (!input) {
			return merged;
		}
		const target: MergedProps = merged;
		for (const key in input) {
			const value: unknown = input[key];
			switch (key) {
				case "style":
					target.style = mergeStyles(target.style, input.style);
					break;
				case "class":
					target.class = mergeClasses(target.class, input.class);
					break;
				default:
					target[key] = isHandler(key, value) ? chained(target[key], value) : value;
			}
		}
		for (const key of Object.getOwnPropertySymbols(input)) {
			target[key] = (input as MergedProps)[key];
		}
		return merged;
	}

	function chained(ours: unknown, theirs: PropHandler | null | undefined): unknown {
		if (!theirs) {
			return ours;
		}
		if (typeof ours !== "function") {
			return preventable(theirs);
		}
		return (...args: unknown[]) => {
			const [event] = args;
			if (isEvent(event)) {
				const marked = makeEventPreventable(event);
				const result = theirs(...args);
				if (!marked.sohedraHandlerPrevented) {
					ours(...args);
				}
				return result;
			}
			const result = theirs(...args);
			ours(...args);
			return result;
		};
	}

	function preventable(handler: PropHandler | null | undefined): PropHandler | null | undefined {
		if (!handler) {
			return handler;
		}
		return (...args) => {
			const [event] = args;
			if (isEvent(event)) {
				makeEventPreventable(event);
			}
			return handler(...args);
		};
	}

	return (props) => {
		let merged = first(props[0]);
		for (let i = 1; i < props.length; i += 1) {
			merged = mergeInto(merged, props[i]);
		}
		return merged;
	};
}

/** `class` merged as `[theirs, ours]`, dropping an undefined side. */
export function mergeClasses<T>(
	ours: T | undefined,
	theirs: T | undefined,
): T | [T, T] | undefined {
	if (theirs === undefined || theirs === null || theirs === "") {
		return ours;
	}
	if (ours === undefined || ours === null || ours === "") {
		return theirs;
	}
	return [theirs, ours];
}

/** `style` strings joined so the rightmost (theirs) declarations win. */
export function mergeStyles(
	ours: string | undefined,
	theirs: string | undefined,
): string | undefined {
	if (!theirs) {
		return ours;
	}
	if (!ours) {
		return theirs;
	}
	return `${ours.trim().replace(/;$/, "")}; ${theirs}`;
}
