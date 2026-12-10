import { untrack } from "svelte";

import type { Platform, PlatformTypes } from "../../foundation/kernel/index.js";
import { generateToastId } from "./toast-id.js";
import { trackToastPromise } from "./toast-promise.js";
import {
	applyLimited,
	createToastMetadata,
	findFocusSuccessor,
	toastStackIndex,
} from "./toast-rules.js";
import { ToastTimers } from "./toast-timers.js";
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
export interface ToastProviderStoreProps {
	/** The default time (in ms) before a toast closes by itself; `0` never. */
	readonly timeout: number | undefined;
	/** How many toasts show at once; older ones are marked limited. */
	readonly limit: number | undefined;
}

/** What the toasts are given once. */
export interface ToastProviderStoreDeps<T extends PlatformTypes = PlatformTypes> {
	/** The platform: its clock for the timers and its focus for a closing toast's successor. */
	readonly platform: Platform<T>;
	/** The platform's reading of where focus is against `element` (the viewport, or a toast). */
	readonly readFocus: (element: T["element"] | null) => ToastFocusSource<T>;
	/** Moves focus back to `element`, where it was before the toasts took it, without scrolling. */
	readonly returnFocus: (element: T["element"]) => void;
}

/** What `updateToastInternal` does besides merging the update. */
export interface ToastInternalUpdateOptions {
	/**
	 * Starts the toast's timer again, as a toast added again with its id does.
	 * @default false
	 */
	readonly restartTimer?: boolean | undefined;
	/**
	 * Counts the update in the toast's `updateKey`, as an update the user made does.
	 * @default false
	 */
	readonly markUpdated?: boolean | undefined;
}

/** What `removeToast` does besides removing the toast. */
export interface ToastRemoveOptions {
	/**
	 * Skips the toast's `onRemove`: it leaves because a toast with its id replaces it.
	 * @default false
	 */
	readonly skipOnRemove?: boolean | undefined;
}

type InternalUpdate<T extends PlatformTypes> = Partial<
	Omit<ToastObject<object, T>, "id" | "updateKey">
>;

const DEFAULT_TIMEOUT = 5000;
const DEFAULT_LIMIT = 3;

/**
 * The toasts of a Toast.Provider: the list newest first with each one's place in the stack, the
 * limit, the auto-dismiss timers and their pausing (hover, keyboard focus, an unfocused window),
 * and where focus goes when a toast holding it closes.
 */
export class ToastProviderStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => ToastProviderStoreProps;
	readonly #platform: Platform<T>;
	readonly #readFocus: (element: T["element"] | null) => ToastFocusSource<T>;
	readonly #returnFocus: (element: T["element"]) => void;

	// 2. Owned objects
	readonly #timers: ToastTimers;

	// 3. State
	// The toasts as the intents left them; `toasts` marks the ones the limit hides.
	#toasts: StoredToast<object, T>[] = $state.raw([]);
	#hovering = $state(false);
	#focused = $state(false);
	#windowFocused = $state(true);
	#viewport: T["element"] | null = $state.raw(null);
	#prevFocusElement: T["element"] | null = $state.raw(null);
	// Where focus was before a press moved it into a toast. Unlike `prevFocusElement`, it renders no
	// focus guards.
	#pointerFocusOrigin: T["element"] | null = null;

	/** The default time before a toast closes by itself. */
	readonly timeout: number = $derived.by(() => this.#props().timeout ?? DEFAULT_TIMEOUT);
	/** How many toasts show at once. */
	readonly limit: number = $derived.by(() => this.#props().limit ?? DEFAULT_LIMIT);
	/** The toasts, newest first, those beyond the limit marked `limited`. */
	readonly toasts: StoredToast<object, T>[] = $derived.by(() =>
		applyLimited(this.#toasts, this.limit),
	);
	/** Each toast's place in the stack, by id. */
	readonly metadata: Map<string, ToastMetadata<T>> = $derived.by(() =>
		createToastMetadata(this.toasts),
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

	constructor(props: () => ToastProviderStoreProps, deps: ToastProviderStoreDeps<T>) {
		this.#props = props;
		this.#platform = deps.platform;
		this.#readFocus = deps.readFocus;
		this.#returnFocus = deps.returnFocus;
		this.#timers = new ToastTimers({
			scheduler: deps.platform.scheduler,
			startPaused: () => this.expandedOrOutOfFocus,
		});
	}

	/** The platform the store was given. */
	get platform(): Platform<T> {
		return this.#platform;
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
		return this.metadata.get(id)?.listIndex ?? -1;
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
	 * Adds a toast, or updates the one with its `id` in place (restarting its timer). A toast
	 * manager's toast comes with its `transitionStatus`, which an update ignores.
	 */
	addToast = <Data extends object>(
		toast: ToastManagerAddOptions<Data, T> & Pick<ToastObject<Data, T>, "transitionStatus">,
	): string =>
		// The toast manager's calls may run in a user's effect.
		untrack(() => {
			const id = toast.id || generateToastId();
			if (toast.id) {
				const existing = this.toast(toast.id);
				if (existing) {
					if (existing.transitionStatus === "ending") {
						this.removeToast(toast.id, { skipOnRemove: true });
					} else {
						const { id: _id, transitionStatus: _status, ...updates } = toast;
						this.updateToastInternal(toast.id, updates, { restartTimer: true, markUpdated: true });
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
			this.#setToasts([added, ...this.toasts]);

			const duration = added.timeout ?? this.timeout;
			if (added.type !== "loading" && duration > 0) {
				this.#timers.schedule(id, duration, () => this.closeToast(id));
			}
			if (this.expandedOrOutOfFocus) {
				this.pauseTimers();
			}
			return id;
		});

	/** Updates a toast that isn't closing; a function update runs only then. */
	updateToast = <Data extends object>(id: string, updates: ToastUpdate<Data, T>): void =>
		// The toast manager's calls may run in a user's effect.
		untrack(() => {
			const previous = this.toast(id);
			if (!previous || previous.transitionStatus === "ending") {
				return;
			}
			// The updater may have called back into the store: the internal update reads it again.
			this.updateToastInternal(
				id,
				typeof updates === "function" ? updates(previous as ToastObject<Data, T>) : updates,
				{ markUpdated: true },
			);
		});

	/**
	 * Merges `updates` into a toast that isn't closing (a late promise result can't block a
	 * dismissal), and schedules, restarts or clears its timer as the result needs.
	 */
	updateToastInternal = (
		id: string,
		updates: InternalUpdate<T>,
		options: ToastInternalUpdateOptions = {},
	): void => {
		const previous = this.toast(id);
		if (!previous || previous.transitionStatus === "ending") {
			return;
		}
		const next: StoredToast<object, T> = {
			...previous,
			...updates,
			...(options.markUpdated && { updateKey: previous.updateKey + 1 }),
		};
		this.#setToasts(this.toasts.map((toast) => (toast.id === id ? next : toast)));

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
				options.restartTimer)
		) {
			this.#timers.clear(id);
			this.#timers.schedule(id, nextTimeout, () => this.closeToast(id));
			if (this.expandedOrOutOfFocus) {
				this.pauseTimers();
			}
		}
	};

	/**
	 * Starts closing a toast (all of them without `id`): it animates out before it is removed.
	 * `onClose` runs for each toast that wasn't closing yet. When keyboard focus was in the viewport
	 * as the close began, it moves to the next toast that stays, else back to the F6 origin; focus
	 * a press put in a closing toast goes back where it was before the press.
	 */
	closeToast = (id?: string): void =>
		// The toast manager's calls may run in a user's effect.
		untrack(() => {
			const focus = this.#readFocus(this.#viewport);
			const before = this.toasts;
			const closeAll = id === undefined;
			let closing: StoredToast<object, T>[];
			if (closeAll) {
				closing = before;
				this.#timers.clearAll();
			} else {
				const toast = this.toast(id);
				if (!toast) {
					return;
				}
				closing = [toast];
				this.#timers.clear(id);
			}
			const pressedFocusCloses =
				focus.inside &&
				!focus.visible &&
				(closeAll || this.#readFocus(closing[0]?.ref?.current ?? null).inside);

			// A closing toast takes no height in the stack: the ones behind it move up as it leaves.
			const next = before.map((toast) =>
				closeAll || toast.id === id
					? { ...toast, transitionStatus: "ending" as const, height: 0 }
					: toast,
			);
			this.#setToasts(next, {
				clearInteraction: next.every((toast) => toast.transitionStatus === "ending"),
			});

			for (const toast of closing) {
				if (toast.transitionStatus !== "ending") {
					toast.onClose?.();
				}
			}

			if (pressedFocusCloses) {
				const origin = this.#pointerFocusOrigin;
				this.#pointerFocusOrigin = null;
				if (origin) {
					this.#returnFocus(origin);
				} else {
					// The toast was reached with F6 before the press.
					this.restoreFocusToPrevElement();
				}
				return;
			}
			if (!focus.inside || !focus.visible) {
				return;
			}
			const successor = closeAll
				? null
				: findFocusSuccessor(this.toasts, this.toastIndex(id), before);
			if (successor) {
				this.#platform.focus.focus(successor);
			} else {
				this.restoreFocusToPrevElement();
			}
		});

	/** Removes a toast that finished animating out, calling its `onRemove` unless skipped. */
	removeToast = (id: string, options: ToastRemoveOptions = {}): void => {
		const index = this.toastIndex(id);
		if (index === -1) {
			return;
		}
		const toast = this.toasts[index];
		if (!options.skipOnRemove) {
			toast?.onRemove?.();
		}
		const next = [...this.toasts];
		next.splice(index, 1);
		this.#setToasts(next);
	};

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

	/**
	 * Moves focus back to where it was before F6 took it, and forgets that place once focus has left
	 * the viewport; until then the focus guards that send focus back stay. Returns whether it left.
	 */
	restoreFocusToPrevElement = (): boolean => {
		const element = this.#prevFocusElement;
		if (element) {
			this.#returnFocus(element);
		}
		const left = !this.#readFocus(this.#viewport).inside;
		if (left) {
			this.#prevFocusElement = null;
		}
		return left;
	};

	/**
	 * A pointer went down in the viewport, before focus moves: from outside, where focus was is
	 * remembered for the close of the toast the press focuses; keyboard focus inside forgets it.
	 */
	viewportPressed = (): void => {
		const focus = this.#readFocus(this.#viewport);
		if (!focus.inside) {
			this.#pointerFocusOrigin = focus.element;
		} else if (focus.visible) {
			this.#pointerFocusOrigin = null;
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

	// Without `clearInteraction`, an empty list ends the hover and focus that expanded it.
	#setToasts(next: StoredToast<object, T>[], options: { clearInteraction?: boolean } = {}): void {
		this.#toasts = next;
		if (options.clearInteraction ?? next.length === 0) {
			this.#hovering = false;
			this.#focused = false;
		}
	}

	// 5. Lifetime
	/** Clears the timers on teardown. Called once by Toast.Provider. */
	connect(): void {
		// The timers never outlive the provider.
		$effect(() => () => this.#timers.clearAll());
	}
}
