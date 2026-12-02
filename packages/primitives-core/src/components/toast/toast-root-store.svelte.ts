import { untrack } from "svelte";

import { type SwipeDirection, SwipeInteraction } from "../../foundation/gesture/index.js";
import {
	ClaimedValue,
	type PlatformTypes,
	type PointerType,
} from "../../foundation/kernel/index.js";
import { toastSwipeDirections } from "./toast-rules.js";
import type { ToastStore } from "./toast-store.svelte.js";
import type {
	ToastActionState,
	ToastCloseState,
	ToastContentState,
	ToastDescriptionState,
	ToastFocusSource,
	ToastObject,
	ToastRef,
	ToastRootState,
	ToastTitleState,
} from "./toast-types.js";

/** The Toast.Root props the store reads. */
export interface ToastRootStoreProps<T extends PlatformTypes> {
	/** The toast the root renders. */
	readonly toast: ToastObject<object, T>;
	/** The direction(s) the toast can be swiped away in. */
	readonly swipeDirection: SwipeDirection | readonly SwipeDirection[];
}

/** What a toast's root is given once. */
export interface ToastRootStoreDeps<T extends PlatformTypes> {
	/** The toasts of the Toast.Provider the root renders in. */
	readonly provider: ToastStore<T>;
}

/** What starting a toast's lifecycle on a root means. */
export interface ToastLifecycleStep {
	/** Whether the root measures the toast now (a new lifecycle). */
	readonly measure: boolean;
	/** Whether the root kept state from an earlier lifecycle that must go (a reused root). */
	readonly reset: boolean;
}

/**
 * One toast's root: its place in the stack, the ids of its title and description, its swipe, and
 * the transitions of its lifecycle (measured on mount, removed once it animated out).
 */
export class ToastRootStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => ToastRootStoreProps<T>;
	readonly #provider: ToastStore<T>;

	// 2. Owned objects
	/** The swipe's settled state: whether one runs, and its direction. */
	readonly swipe: SwipeInteraction = new SwipeInteraction();
	/** The id of the Toast.Title that shows something, which names the toast. */
	readonly titleId: ClaimedValue<string> = new ClaimedValue<string>();
	/** The id of the Toast.Description that shows something, which describes the toast. */
	readonly descriptionId: ClaimedValue<string> = new ClaimedValue<string>();

	// 3. Public state
	// Bookkeeping nothing renders: the toast id the root last started a lifecycle for, and the
	// platform's measurement of the toast's natural height (registered by the root).
	#lastToastId: string | undefined;
	#measure: ((flush?: boolean) => void) | null = null;

	/** The toast the root renders. */
	readonly toast: ToastObject<object, T> = $derived.by(() => this.#props().toast);
	/** The toast's index among the toasts not animating out. */
	readonly visibleIndex: number = $derived.by(() =>
		this.#provider.toastVisibleIndex(this.toast.id),
	);
	/** The sum of the heights of the toasts in front of it. */
	readonly offsetY: number = $derived.by(() => this.#provider.toastOffsetY(this.toast.id));
	/** Whether the toasts are expanded. */
	readonly expanded: boolean = $derived.by(() => this.#provider.expanded);
	/** The index the stacking variable shows. */
	readonly stackIndex: number = $derived.by(() => this.#provider.toastStackIndex(this.toast.id));
	/** The directions the toast swipes away in: none for an anchored toast. */
	readonly swipeDirections: readonly SwipeDirection[] = $derived.by(() =>
		toastSwipeDirections(this.toast.positionerProps, this.#props().swipeDirection),
	);
	/** Whether the toast is announced urgently. */
	readonly highPriority: boolean = $derived.by(() => this.toast.priority === "high");
	/** A high-priority toast is announced by the viewport's alert copy until focus reaches it. */
	readonly ariaHidden: boolean = $derived.by(() => this.highPriority && !this.#provider.focused);

	/** Toast.Root's state. */
	readonly state: ToastRootState = $derived.by(() => ({
		transitionStatus: this.toast.transitionStatus,
		expanded: this.expanded,
		limited: this.toast.limited || false,
		type: this.toast.type,
		swiping: this.swipe.swiping,
		swipeDirection: this.swipe.direction,
	}));
	/** Toast.Content's state. */
	readonly contentState: ToastContentState = $derived.by(() => ({
		expanded: this.expanded,
		behind: this.visibleIndex > 0,
	}));
	/** Toast.Title's state. */
	readonly titleState: ToastTitleState = $derived.by(() => ({ type: this.toast.type }));
	/** Toast.Description's state. */
	readonly descriptionState: ToastDescriptionState = $derived.by(() => ({
		type: this.toast.type,
	}));
	/** Toast.Close's state. */
	readonly closeState: ToastCloseState = $derived.by(() => ({ type: this.toast.type }));
	/** Toast.Action's state. */
	readonly actionState: ToastActionState = $derived.by(() => ({ type: this.toast.type }));

	constructor(props: () => ToastRootStoreProps<T>, deps: ToastRootStoreDeps<T>) {
		this.#props = props;
		this.#provider = deps.provider;
	}

	/** The toasts of the provider the root renders in. */
	get provider(): ToastStore<T> {
		return this.#provider;
	}

	// 4. Intents

	/**
	 * The toast the root shows changed (or it mounted): a toast just added, or a different toast in
	 * a reused root, starts a new lifecycle. The ending update of the same toast doesn't.
	 */
	lifecycle = (): ToastLifecycleStep =>
		untrack(() => {
			const { id, transitionStatus } = this.toast;
			const previous = this.#lastToastId;
			if (transitionStatus !== "starting" && previous === id) {
				return { measure: false, reset: false };
			}
			this.#lastToastId = id;
			if (previous !== undefined) {
				this.swipe.reset();
			}
			return { measure: true, reset: previous !== undefined };
		});

	/** The root registers how it measures the toast's height. */
	setMeasure = (measure: ((flush?: boolean) => void) | null): void => {
		this.#measure = measure;
	};

	/** Measures the toast again (its content changed); `flush` applies the result at once. */
	remeasure = (flush = false): void => this.#measure?.(flush);

	/** The toast's natural height was measured: it is placed in the stack and stops starting. */
	measured = (height: number, ref: ToastRef<T>): void => {
		this.#provider.updateToastInternal(
			untrack(() => this.toast.id),
			{ ref, height, transitionStatus: undefined },
		);
	};

	/** The toast's exit animations finished: it leaves the list. */
	animationsFinished = (): void =>
		untrack(() => {
			if (this.toast.transitionStatus === "ending") {
				this.#provider.removeToast(this.toast.id);
			}
		});

	/** Escape closes the toast while focus is inside it. */
	escape = (focusInside: boolean, source: ToastFocusSource): void => {
		if (focusInside) {
			this.close(source);
		}
	};

	/** Closes the toast (a close button, Escape, a swipe). */
	close = (source: ToastFocusSource): void =>
		this.#provider.closeToast(
			untrack(() => this.toast.id),
			source,
		);

	/** A primary press on the toast, before it is known to start a swipe: a touch pauses the timers. */
	pressed = (pointerType: PointerType): void => {
		if (pointerType === "touch") {
			this.#provider.pauseTimers();
		}
	};

	/** A swipe started on the toast: the stack expands (as while hovered). */
	swipeStarted = (): void => {
		this.#provider.setHovering(true);
	};

	/** A swipe released past its threshold in `direction`: the toast closes. */
	swiped = (_direction: SwipeDirection, source: ToastFocusSource): void => this.close(source);
}
