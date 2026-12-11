import type { SwipeDirection } from "../../foundation/gesture/index.js";
import type { PlatformTypes, Timeout, Scheduler, Platform } from "../../foundation/kernel/index.js";
import type { Align, Side, MeasuredPosition } from "../../foundation/position/index.js";
import type { TransitionStatus } from "../../foundation/presence/index.js";
import type { ToastProviderStore } from "./toast-provider-store.svelte.js";

/** A toast's element, as the platform registers it. */
export interface ToastRef<T extends PlatformTypes = PlatformTypes> {
	/** The toast's root element, while it is mounted. */
	readonly current: T["element"] | null;
}

/**
 * A toast as core sees it. `title`, `description`, `actionProps` and `positionerProps` are the
 * platform's content and props; core only stores them.
 */
export interface ToastObject<
	Data extends object = object,
	T extends PlatformTypes = PlatformTypes,
> {
	/** The unique identifier for the toast. */
	id: string;
	/** The ref for the toast. */
	ref?: ToastRef<T> | undefined;
	/** The title of the toast. */
	title?: unknown;
	/**
	 * The type of the toast. Used to conditionally style the toast,
	 * including conditionally rendering elements based on the type.
	 */
	type?: string | undefined;
	/** The description of the toast. */
	description?: unknown;
	/**
	 * The amount of time (in ms) before the toast is auto dismissed.
	 * A value of `0` will prevent the toast from being dismissed automatically.
	 * @default 5000
	 */
	timeout?: number | undefined;
	/**
	 * The priority of the toast.
	 * - `low` - The toast will be announced politely.
	 * - `high` - The toast will be announced urgently.
	 * @default 'low'
	 */
	priority?: "low" | "high" | undefined;
	/** The transition status of the toast. */
	transitionStatus?: "starting" | "ending" | undefined;
	/** A counter that increments whenever the toast is updated or upserted. */
	updateKey?: number | undefined;
	/** Determines if the toast was limited because the toast limit was exceeded. */
	limited?: boolean | undefined;
	/** The height of the toast. */
	height?: number | undefined;
	/** Callback function to be called when the toast is closed. */
	onClose?: (() => void) | undefined;
	/**
	 * Callback function to be called when the toast is removed from the list after any animations
	 * are complete when closed.
	 */
	onRemove?: (() => void) | undefined;
	/** The props for the action button. */
	actionProps?: unknown;
	/** The props forwarded to the toast positioner element when rendering anchored toasts. */
	positionerProps?: unknown;
	/** Custom data for the toast. */
	data?: Data | undefined;
}

/** A toast once it lives in the store: it always has an `updateKey`. */
export type StoredToast<
	Data extends object = object,
	T extends PlatformTypes = PlatformTypes,
> = ToastObject<Data, T> & { updateKey: number };

/** What adding a toast takes: a toast without the fields the store keeps itself. */
export interface ToastManagerAddOptions<
	Data extends object,
	T extends PlatformTypes = PlatformTypes,
> extends Omit<
	ToastObject<Data, T>,
	"id" | "transitionStatus" | "height" | "ref" | "limited" | "updateKey"
> {
	/**
	 * The unique identifier for the toast. Adding a toast with an existing ID
	 * updates it in place and refreshes its auto-dismiss timer.
	 */
	id?: string | undefined;
}

/** What updating a toast takes: any field a caller may change. */
export interface ToastManagerUpdateOptions<
	Data extends object,
	T extends PlatformTypes = PlatformTypes,
> extends Partial<
	Omit<ToastObject<Data, T>, "id" | "ref" | "height" | "transitionStatus" | "limited" | "updateKey">
> {}

/** What a promise toast shows while loading, on success and on error. */
export interface ToastManagerPromiseOptions<
	Value,
	Data extends object,
	T extends PlatformTypes = PlatformTypes,
> {
	/** The toast while the promise is pending: a description, or its fields (an `id` too). */
	loading: string | ToastManagerAddOptions<Data, T>;
	/** The toast once the promise resolves, or a function of the result giving it. */
	success:
		| string
		| ToastManagerUpdateOptions<Data, T>
		| ((result: Value) => string | ToastManagerUpdateOptions<Data, T>);
	/** The toast once the promise rejects, or a function of the error giving it. */
	error:
		| string
		| ToastManagerUpdateOptions<Data, T>
		| ((error: unknown) => string | ToastManagerUpdateOptions<Data, T>);
}

/** An update: new values, or a function of the current toast returning them. */
export type ToastUpdate<Data extends object, T extends PlatformTypes = PlatformTypes> =
	| ToastManagerUpdateOptions<Data, T>
	| ((prevToast: ToastObject<Data, T>) => ToastManagerUpdateOptions<Data, T>);

/** The options a toast manager event carries: the action's own fields. */
export type ToastManagerEventOptions = object;

/** What a toast manager emits to the providers subscribed to it. */
export interface ToastManagerEvent {
	/** The call the manager received. */
	action: "add" | "close" | "update" | "promise";
	/** The call's arguments, as one object. */
	options: ToastManagerEventOptions;
}

/** Where a toast sits in the list. */
export interface ToastMetadata<T extends PlatformTypes = PlatformTypes> {
	/** The toast. */
	readonly value: StoredToast<object, T>;
	/** Its index among all toasts, newest first. */
	readonly listIndex: number;
	/** Its index among the toasts not animating out (`-1` while it does). */
	readonly visibleIndex: number;
	/** The sum of the heights of the toasts in front of it. */
	readonly offsetY: number;
}

/** Where focus is, as the platform reads it against one element of the toasts. */
export interface ToastFocusFacts<T extends PlatformTypes = PlatformTypes> {
	/** The focused element: the document's body (or `null`) while no other element has focus. */
	readonly element: T["element"] | null;
	/** Whether focus is on the element read, or inside it. */
	readonly inside: boolean;
	/** Whether the focus shows as keyboard focus (`true` where the platform can't tell). */
	readonly visible: boolean;
}

export interface ToastViewportState {
	/** Whether toasts are expanded in the viewport. */
	expanded: boolean;
}

export interface ToastRootState {
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
	/** Whether the toasts in the viewport are expanded. */
	expanded: boolean;
	/** Whether the toast was limited because the toast limit was exceeded. */
	limited: boolean;
	/** The type of the toast. */
	type: string | undefined;
	/** Whether the toast is being swiped. */
	swiping: boolean;
	/** The direction the toast is being swiped. */
	swipeDirection: SwipeDirection | undefined;
}

export interface ToastContentState {
	/** Whether the toasts in the viewport are expanded. */
	expanded: boolean;
	/** Whether the toast is behind the frontmost toast in the stack. */
	behind: boolean;
}

export interface ToastTitleState {
	/** The type of the toast. */
	type: string | undefined;
}

export interface ToastDescriptionState {
	/** The type of the toast. */
	type: string | undefined;
}

export interface ToastCloseState {
	/** The type of the toast. */
	type: string | undefined;
}

export interface ToastActionState {
	/** The type of the toast. */
	type: string | undefined;
}

export interface ToastProviderState {}

export interface ToastPortalState {}

export interface ToastPositionerState {
	/** The side of the anchor the component is placed on. */
	side: Side;
	/** The alignment of the component relative to the anchor. */
	align: Align;
	/** Whether the anchor element is hidden. */
	anchorHidden: boolean;
}

export interface ToastArrowState {
	/** The side of the anchor the component is placed on. */
	side: Side;
	/** The alignment of the component relative to the anchor. */
	align: Align;
	/** Whether the arrow cannot be centered on the anchor. */
	uncentered: boolean;
}

/** A toast manager for use outside components: the providers given it carry out its calls. */
export interface ToastHandle<
	Data extends object = object,
	T extends PlatformTypes = PlatformTypes,
> {
	/** Private apart from Toast.Provider, which subscribes to carry out the calls. */
	" subscribe": (listener: (data: ToastManagerEvent) => void) => () => void;
	/** Adds a toast; returns its id. */
	add: <D extends Data = Data>(options: ToastManagerAddOptions<D, T>) => string;
	/** Closes a toast, or every toast without `id`. */
	close: (id?: string) => void;
	/** Updates a toast. */
	update: <D extends Data = Data>(id: string, updates: ToastUpdate<D, T>) => void;
	/** Shows a toast that follows a promise; returns the promise with its handling attached. */
	promise: <Value, D extends Data = Data>(
		promiseValue: Promise<Value>,
		options: ToastManagerPromiseOptions<Value, D, T>,
	) => Promise<Value>;
}

/** What Toast.Positioner's store is given once. */
export interface ToastPositionerStoreDeps {
	/** The position before the first computation. */
	readonly initial: MeasuredPosition;
}

/** What a promise toast calls on the provider's store. */
export interface ToastPromiseView<T extends PlatformTypes> {
	/** Adds the loading toast; returns its id. */
	addToast<Data extends object>(toast: ToastManagerAddOptions<Data, T>): string;
	/** Turns the loading toast into a success or error toast. */
	updateToast<Data extends object>(id: string, updates: ToastUpdate<Data, T>): void;
}

export interface TimerEntry {
	timeout: Timeout | undefined;
	/** When the timeout last started running. */
	start: number;
	/** The full delay, to restart a timer that elapsed while throttled. */
	delay: number;
	/** Time left before the toast closes, excluding paused time. */
	remaining: number;
	callback: () => void;
}

/** What the toasts' timers are given once. */
export interface ToastTimersDeps {
	/** The platform's clock and timers. */
	readonly scheduler: Scheduler;
	/** Whether a timer scheduled now waits for a resume: the stack holds the user's attention. */
	readonly startPaused: () => boolean;
}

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
	readonly readFocus: (element: T["element"] | null) => ToastFocusFacts<T>;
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

export type InternalUpdate<T extends PlatformTypes> = Partial<
	Omit<ToastObject<object, T>, "id" | "updateKey">
>;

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
	readonly provider: ToastProviderStore<T>;
}

/** What starting a toast's lifecycle on a root means. */
export interface ToastLifecycleStep {
	/** Whether the root measures the toast now (a new lifecycle). */
	readonly measure: boolean;
	/** Whether the root kept state from an earlier lifecycle that must go (a reused root). */
	readonly reset: boolean;
}

/** What Toast.Viewport's store reads from and asks of the provider's toasts (`ToastProviderStore`). */
export interface ToastViewportView<T extends PlatformTypes = PlatformTypes> {
	/** The platform: its clock and its focus. */
	readonly platform: Platform<T>;
	/** The toasts, newest first. */
	readonly toasts: readonly StoredToast<object, T>[];
	/** Whether keyboard focus is in the viewport. */
	readonly focused: boolean;
	/** Whether the timers wait. */
	readonly expandedOrOutOfFocus: boolean;
	/** The viewport's element. */
	readonly viewport: T["element"] | null;
	/** Where focus was before F6 took it to the viewport. */
	readonly prevFocusElement: T["element"] | null;
	/** Pauses every timer. */
	pauseTimers(): void;
	/** Resumes every timer. */
	resumeTimers(): void;
	/** The pointer entered or left the viewport. */
	setHovering(hovering: boolean): void;
	/** Keyboard focus came into or left the viewport. */
	setFocused(focused: boolean): void;
	/** The window gained or lost focus. */
	setWindowFocused(focused: boolean): void;
	/** Where focus was before the viewport took it. */
	setPrevFocusElement(element: T["element"] | null): void;
	/** Moves focus back to where it was before F6 took it; returns whether it left the viewport. */
	restoreFocusToPrevElement(): boolean;
	/** A pointer went down in the viewport, before focus moves. */
	viewportPressed(): void;
}

/** What Toast.Viewport's store is given once. */
export interface ViewportActivityDeps<T extends PlatformTypes = PlatformTypes> {
	/** The toasts of the Toast.Provider the viewport renders in. */
	readonly provider: ToastViewportView<T>;
}
