import { untrack } from "svelte";

import type { Platform, PlatformTypes } from "../../foundation/kernel/index.js";
import { watch } from "../../foundation/kernel/index.js";
import { generateToastId } from "./toast-id.js";
import { trackToastPromise } from "./toast-promise.js";
import {
	applyLimited,
	createToastMetadata,
	findFocusSuccessor,
	toastStackIndex,
} from "./toast-rules.js";
import { ToastTimerStore } from "./toast-timer-store.js";
import type {
	StoredToast,
	ToastFocusSource,
	ToastManagerAddOptions,
	ToastManagerPromiseOptions,
	ToastMetadata,
	ToastObject,
	ToastUpdate,
	ToastViewportState,
} from "./toast-types.js";

/** The Toast.Provider props the store reads. */
export interface ToastStoreProps {
	/** The default time (in ms) before a toast closes by itself; `0` never. */
	readonly timeout: number | undefined;
	/** How many toasts show at once; older ones are marked limited. */
	readonly limit: number | undefined;
}

/** What the toasts are given once. */
export interface ToastStoreDeps<T extends PlatformTypes = PlatformTypes> {
	/** The platform: its clock for the timers and its focus for a closing toast's successor. */
	readonly platform: Platform<T>;
}

type InternalUpdate<T extends PlatformTypes> = Partial<
	Omit<ToastObject<object, T>, "id" | "updateKey">
>;

const DEFAULT_TIMEOUT = 5000;
const DEFAULT_LIMIT = 3;

/**
 * The toasts of a Toast.Provider: the list newest first with each one's place in the stack, the
 * limit, the auto-dismiss timers and their pausing (hover, keyboard focus, an unfocused window),
 * and where focus goes when a toast closes under keyboard focus.
 */
export class ToastStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => ToastStoreProps;
	readonly #platform: Platform<T>;

	// 2. Owned objects
	readonly #timers: ToastTimerStore;

	// 3. Public state
	#toasts: StoredToast<object, T>[] = $state.raw([]);
	#hovering = $state(false);
	#focused = $state(false);
	#windowFocused = $state(true);
	#viewport: T["element"] | null = $state.raw(null);
	#prevFocusElement: T["element"] | null = $state.raw(null);
	// The platform's reading of where focus is, for closes no platform call carries (timeouts).
	#readFocus: (() => ToastFocusSource) | null = null;

	/** The default time before a toast closes by itself. */
	readonly timeout: number = $derived.by(() => this.#props().timeout ?? DEFAULT_TIMEOUT);
	/** How many toasts show at once. */
	readonly limit: number = $derived.by(() => this.#props().limit ?? DEFAULT_LIMIT);
	/** Each toast's place in the stack, by id. */
	readonly metadata: Map<string, ToastMetadata<T>> = $derived.by(() =>
		createToastMetadata(this.#toasts),
	);
	/** Whether there are no toasts. */
	readonly isEmpty: boolean = $derived.by(() => this.#toasts.length === 0);
	/** Whether the toasts are expanded: hovered or holding keyboard focus. */
	readonly expanded: boolean = $derived.by(() => this.#hovering || this.#focused);
	/** Whether the timers wait: the stack is expanded or the window has lost focus. */
	readonly expandedOrOutOfFocus: boolean = $derived.by(
		() => this.#hovering || this.#focused || !this.#windowFocused,
	);
	/** Toast.Viewport's state. */
	readonly viewportState: ToastViewportState = $derived.by(() => ({ expanded: this.expanded }));

	constructor(props: () => ToastStoreProps, deps: ToastStoreDeps<T>) {
		this.#props = props;
		this.#platform = deps.platform;
		this.#timers = new ToastTimerStore({
			scheduler: deps.platform.scheduler,
			startPaused: () => this.expandedOrOutOfFocus,
		});
	}

	/** The platform the store was given. */
	get platform(): Platform<T> {
		return this.#platform;
	}

	/** The toasts, newest first. */
	get toasts(): StoredToast<object, T>[] {
		return this.#toasts;
	}

	/** Whether the pointer is over the viewport (or a swipe holds it expanded). */
	get hovering(): boolean {
		return this.#hovering;
	}

	/** Whether keyboard focus is in the viewport. */
	get focused(): boolean {
		return this.#focused;
	}

	/** Whether the window has focus. */
	get windowFocused(): boolean {
		return this.#windowFocused;
	}

	/** The viewport's element, while it is mounted. */
	get viewport(): T["element"] | null {
		return this.#viewport;
	}

	/** Where focus was before the viewport took it (F6). */
	get prevFocusElement(): T["element"] | null {
		return this.#prevFocusElement;
	}

	/** The toast with `id`. */
	toast(id: string): StoredToast<object, T> | undefined {
		return this.metadata.get(id)?.value;
	}

	/** The toast's index among all toasts, newest first; `-1` when it isn't in the list. */
	toastIndex(id: string): number {
		return this.metadata.get(id)?.domIndex ?? -1;
	}

	/** The toast's index among the toasts not animating out. */
	toastVisibleIndex(id: string): number {
		return this.metadata.get(id)?.visibleIndex ?? -1;
	}

	/** The sum of the heights of the toasts in front of it. */
	toastOffsetY(id: string): number {
		return this.metadata.get(id)?.offsetY ?? 0;
	}

	/** The index the toast's stacking variable shows. */
	toastStackIndex(id: string): number {
		return toastStackIndex(this.metadata.get(id));
	}

	// 4. Intents

	/** The viewport's element mounted (`viewport`) or unmounted (`null`). */
	setViewport = (viewport: T["element"] | null): void => {
		this.#viewport = viewport;
	};

	/** The pointer entered or left the viewport. */
	setHovering = (hovering: boolean): void => {
		this.#hovering = hovering;
	};

	/** Keyboard focus came into or left the viewport. */
	setFocused = (focused: boolean): void => {
		this.#focused = focused;
	};

	/** The window gained or lost focus. */
	setWindowFocused = (focused: boolean): void => {
		this.#windowFocused = focused;
	};

	/** Where focus was before the viewport took it. */
	setPrevFocusElement = (element: T["element"] | null): void => {
		this.#prevFocusElement = element;
	};

	/**
	 * The platform registers how it reads where focus is. A toast closed by its timeout hands focus
	 * on as any other close does, and no event brings that reading with the close.
	 */
	setFocusFacts = (read: (() => ToastFocusSource) | null): void => {
		this.#readFocus = read;
	};

	/** Adds a toast, or updates the one with its `id` in place (restarting its timer). */
	addToast = <Data extends object>(toast: ToastManagerAddOptions<Data, T>): string =>
		untrack(() => {
			const id = toast.id || generateToastId();
			if (toast.id) {
				const existing = this.toast(toast.id);
				if (existing) {
					if (existing.transitionStatus === "ending") {
						this.removeToast(toast.id, true);
					} else {
						const { id: _id, transitionStatus: _status, ...updates } = toast;
						this.updateToastInternal(toast.id, updates, true, true);
						return toast.id;
					}
				}
			}

			const added: StoredToast<Data, T> = {
				...toast,
				id,
				updateKey: 0,
				transitionStatus: "starting",
			};
			this.#setToasts(applyLimited([added, ...this.#toasts], this.limit));

			const duration = added.timeout ?? this.timeout;
			if (added.type !== "loading" && duration > 0) {
				this.#timers.schedule(id, duration, () => this.#closeOnTimeout(id));
			}
			if (this.expandedOrOutOfFocus) {
				this.pauseTimers();
			}
			return id;
		});

	/** Updates a toast that isn't closing; a function update runs only then. */
	updateToast = <Data extends object>(id: string, updates: ToastUpdate<Data, T>): void =>
		untrack(() => {
			const previous = this.toast(id);
			if (!previous || previous.transitionStatus === "ending") {
				return;
			}
			// The updater may have called back into the store: the internal update reads it again.
			this.updateToastInternal(
				id,
				typeof updates === "function" ? updates(previous as ToastObject<Data, T>) : updates,
				false,
				true,
			);
		});

	/**
	 * Merges `updates` into a toast that isn't closing (a late promise result can't block a
	 * dismissal), and schedules, restarts or clears its timer as the result needs.
	 */
	updateToastInternal = (
		id: string,
		updates: InternalUpdate<T>,
		resetTimer = false,
		markUpdated = false,
	): void =>
		untrack(() => {
			const previous = this.toast(id);
			if (!previous || previous.transitionStatus === "ending") {
				return;
			}
			const next: StoredToast<object, T> = {
				...previous,
				...updates,
				...(markUpdated && { updateKey: previous.updateKey + 1 }),
			};
			this.#setToasts(this.#toasts.map((toast) => (toast.id === id ? next : toast)));

			const nextTimeout = next.timeout ?? this.timeout;
			const previousTimeout = previous.timeout ?? this.timeout;
			const shouldHaveTimer =
				next.transitionStatus !== "ending" && next.type !== "loading" && nextTimeout > 0;
			const hasTimer = this.#timers.has(id);

			if (!shouldHaveTimer && hasTimer) {
				this.#timers.clear(id);
				return;
			}
			if (
				shouldHaveTimer &&
				(!hasTimer ||
					previousTimeout !== nextTimeout ||
					Object.prototype.hasOwnProperty.call(updates, "timeout") ||
					previous.type === "loading" ||
					resetTimer)
			) {
				this.#timers.clear(id);
				this.#timers.schedule(id, nextTimeout, () => this.#closeOnTimeout(id));
				if (this.expandedOrOutOfFocus) {
					this.pauseTimers();
				}
			}
		});

	/**
	 * Starts closing a toast (all of them without `id`): it animates out before it is removed.
	 * `onClose` runs for each toast that wasn't closing yet. When keyboard focus is in the viewport
	 * (`source`), it moves to the next toast that stays, else back where it was before the viewport.
	 */
	closeToast = (id?: string, source?: ToastFocusSource): void =>
		untrack(() => {
			const closeAll = id === undefined;
			let closing: StoredToast<object, T>[];
			if (closeAll) {
				closing = this.#toasts;
				this.#timers.clearAll();
			} else {
				const toast = this.toast(id);
				if (!toast) {
					return;
				}
				closing = [toast];
				this.#timers.clear(id);
			}

			const next = applyLimited(
				this.#toasts.map((toast) =>
					closeAll || toast.id === id
						? { ...toast, transitionStatus: "ending" as const, height: 0 }
						: toast,
				),
				this.limit,
			);
			this.#setToasts(next, !next.some((toast) => toast.transitionStatus !== "ending"));

			for (const toast of closing) {
				if (toast.transitionStatus !== "ending") {
					toast.onClose?.();
				}
			}

			if (!source?.keyboardFocusInViewport) {
				return;
			}
			if (closeAll) {
				this.restoreFocusToPrevElement();
				return;
			}
			const successor = findFocusSuccessor(this.#toasts, this.toastIndex(id));
			const element = successor?.ref?.current;
			if (successor) {
				if (element) {
					this.#platform.focus.focus(element);
				}
			} else {
				this.restoreFocusToPrevElement();
			}
		});

	/** Removes a toast that finished animating out, calling its `onRemove` unless skipped. */
	removeToast = (id: string, skipOnRemove = false): void =>
		untrack(() => {
			const index = this.toastIndex(id);
			if (index === -1) {
				return;
			}
			const toast = this.#toasts[index];
			if (!skipOnRemove) {
				toast?.onRemove?.();
			}
			const next = [...this.#toasts];
			next.splice(index, 1);
			this.#setToasts(next);
		});

	/**
	 * A loading toast that becomes a success or error toast when `promise` settles. Returns the
	 * promise with the toast's handling attached (it rejects as `promise` does).
	 */
	promiseToast = <Value, Data extends object>(
		promise: Promise<Value>,
		options: ToastManagerPromiseOptions<Value, Data, T>,
	): Promise<Value> => trackToastPromise(this, promise, options);

	/** Pauses every timer, keeping the time each has left. */
	pauseTimers = (): void => this.#timers.pause();

	/** Resumes every timer with the time it had left (the full delay if none). */
	resumeTimers = (): void => this.#timers.resume();

	/** Moves focus back to where it was before the viewport took it. */
	restoreFocusToPrevElement = (): void => {
		const element = untrack(() => this.#prevFocusElement);
		if (element) {
			this.#platform.focus.focus(element, { preventScroll: true });
		}
	};

	/**
	 * A touch outside the viewport ends the paused interaction state, even when the window's focus
	 * didn't change.
	 */
	touchedOutside = (): void => {
		this.resumeTimers();
		this.#hovering = false;
		this.#focused = false;
	};

	/** A toast's timeout ran out. */
	#closeOnTimeout(id: string): void {
		this.closeToast(id, this.#readFocus?.());
	}

	#setToasts(next: StoredToast<object, T>[], clearInteraction = next.length === 0): void {
		this.#toasts = next;
		if (clearInteraction) {
			this.#hovering = false;
			this.#focused = false;
		}
	}

	// 5. Lifetime
	/** Recomputes the limited flags when the limit changes; clears the timers on teardown. */
	connect(): void {
		// A changed limit recomputes the toasts' `limited` flags.
		watch(
			() => this.limit,
			(limit) => {
				this.#toasts = applyLimited(this.#toasts, limit);
			},
			{ lazy: true },
		);
		// The timers never outlive the provider.
		$effect(() => () => this.#timers.clearAll());
	}
}
