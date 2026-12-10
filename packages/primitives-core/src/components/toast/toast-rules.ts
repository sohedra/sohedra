// Toast's own decisions about its list: each toast's place in the stack, which toasts the limit
// hides, what a promise toast shows for each phase, and where focus goes when a toast closes.
import type { PlatformTypes } from "../../foundation/kernel/index.js";
import type { StoredToast, ToastManagerAddOptions, ToastMetadata } from "./toast-types.js";

/** Each toast's index (overall and among the ones not leaving) and its offset in the stack. */
export function createToastMetadata<T extends PlatformTypes>(
	toasts: readonly StoredToast<object, T>[],
): Map<string, ToastMetadata<T>> {
	const metadata = new Map<string, ToastMetadata<T>>();
	let visibleIndex = 0;
	let offsetY = 0;
	toasts.forEach((toast, listIndex) => {
		const ending = toast.transitionStatus === "ending";
		metadata.set(toast.id, {
			value: toast,
			listIndex,
			visibleIndex: ending ? -1 : visibleIndex,
			offsetY,
		});
		offsetY += toast.height || 0;
		if (!ending) {
			visibleIndex += 1;
		}
	});
	return metadata;
}

/**
 * Marks the toasts (not leaving) beyond `limit` as limited, newest first: the newest `limit` stay
 * visible. A toast whose flag doesn't change keeps its object.
 */
export function applyLimited<T extends PlatformTypes>(
	toasts: readonly StoredToast<object, T>[],
	limit: number,
): StoredToast<object, T>[] {
	let activeIndex = 0;
	return toasts.map((toast) => {
		if (toast.transitionStatus === "ending") {
			return toast;
		}
		const limited = activeIndex >= limit;
		activeIndex += 1;
		return toast.limited === limited ? toast : { ...toast, limited };
	});
}

/** A promise toast's options for one phase: a string is its description. */
export function resolvePromiseOptions<Value, Data extends object, T extends PlatformTypes>(
	options:
		| string
		| ToastManagerAddOptions<Data, T>
		| ((result: Value) => string | ToastManagerAddOptions<Data, T>),
	result?: Value,
): ToastManagerAddOptions<Data, T> {
	if (typeof options === "string") {
		return { description: options };
	}
	if (typeof options === "function") {
		const resolved = options(result as Value);
		return typeof resolved === "string" ? { description: resolved } : resolved;
	}
	return options;
}

/**
 * The element focus moves to when the toast at `index` closes: the next toast's that can take
 * focus, else the previous one's; `null` when none can. A toast can't while it animates out, before
 * it has an element, or when `before` (the list as the close began) limits it: it is still inert.
 */
export function findFocusSuccessor<T extends PlatformTypes>(
	toasts: readonly StoredToast<object, T>[],
	index: number,
	before: readonly StoredToast<object, T>[],
): T["element"] | null {
	const inert = new Set(before.filter((toast) => toast.limited).map((toast) => toast.id));
	const scan = (from: number, step: number) => {
		for (let i = from; i >= 0 && i < toasts.length; i += step) {
			const toast = toasts[i]!;
			const element = toast.ref?.current;
			if (toast.transitionStatus !== "ending" && element && !inert.has(toast.id)) {
				return element;
			}
		}
		return null;
	};
	return scan(index + 1, 1) ?? scan(index - 1, -1);
}

/**
 * The index a toast's stacking variable shows: its place among the toasts not leaving, or, while
 * it animates out, its place among all toasts.
 */
export function toastStackIndex(metadata: ToastMetadata | undefined): number {
	if (!metadata) {
		return -1;
	}
	return metadata.value.transitionStatus === "ending" ? metadata.listIndex : metadata.visibleIndex;
}

/** The directions a toast swipes away in: none while it is anchored to an element. */
export function toastSwipeDirections<D extends string>(
	positionerProps: unknown,
	swipeDirection: D | readonly D[],
): readonly D[] {
	const anchor = (positionerProps as { anchor?: unknown } | undefined)?.anchor;
	if (anchor !== undefined) {
		return [];
	}
	return typeof swipeDirection === "string" ? [swipeDirection] : swipeDirection;
}
