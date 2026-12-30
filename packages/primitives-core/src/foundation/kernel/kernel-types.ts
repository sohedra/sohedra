import type { REASONS } from "./kernel-reasons.js";

/**
 * An event passed to a user handler that Sohedra merges with its own. Calling
 * `preventSohedraHandler()` skips Sohedra's handler for this event without calling
 * `preventDefault()`.
 */
export type SohedraEvent<E> = E & {
	preventSohedraHandler: () => void;
	readonly sohedraHandlerPrevented?: boolean | undefined;
};

type WithPreventSohedraHandler<T> = T extends (event: infer E) => infer R
	? (event: SohedraEvent<E>) => R
	: T;

/** Adds `preventSohedraHandler` to the event of every `on*` handler in `T`. */
export type WithSohedraEvent<T> = {
	[K in keyof T]: K extends `on${string}` ? WithPreventSohedraHandler<T[K]> : T[K];
};

/**
 * Props as a merge sees them: string keys, plus symbol keys for attachments. `class` and `style`
 * are the two keys it treats on their own.
 */
export type MergedProps = Record<PropertyKey, unknown> & {
	class?: unknown;
	style?: string | undefined;
};

/** A props object, or a function of the props merged so far (left to right) returning new ones. */
export type PropsMergeInput<P extends MergedProps> = P | ((merged: P) => P) | undefined;

/** A handler among the merged props. */
export type PropHandler = (...args: unknown[]) => unknown;

/** What a merge asks of its platform. */
export interface PropsMergeOptions {
	/** Whether a prop of this name is an element's event handler, which chains. */
	readonly isHandlerName: (name: string) => boolean;
	/** Whether a handler's first argument is an event, which `preventSohedraHandler()` goes on. */
	readonly isEvent: (value: unknown) => value is object;
}

/** The axis a component is laid out along. */
export type Orientation = "horizontal" | "vertical";

/** The direction text runs in: left to right, or right to left. */
export type TextDirection = "ltr" | "rtl";

/**
 * A `$bindable` prop as a store sees it: read `value`, assign to it to write. A function binding
 * may decline a write, so a store that needs to know reads the value back.
 */
export interface Bound<T> {
	value: T;
}

/**
 * The types a platform plugs into core. Core reaches them only through a type parameter
 * (`T["element"]`), so it never sees a platform's element or event types.
 */
export interface PlatformTypes {
	/** The platform's element handle. Core compares handles by identity and hands them back. */
	element: object;
	/**
	 * The native event per change reason: the type of a change's `event`, including
	 * `imperative-action`. It must have a `none` entry, which a reason it doesn't list gets
	 * (without one, such a change's event is typed `unknown`).
	 */
	events: Record<string, unknown>;
	/** Change reasons the platform adds to core's `REASONS` (a platform's back key). */
	reasons: string;
}

/** The event a platform passes with a change for `Reason`. */
export type PlatformEvent<
	T extends PlatformTypes,
	Reason extends string = string,
> = Reason extends keyof T["events"] ? T["events"][Reason] : T["events"]["none"];

/** Any event of the platform, for code that only forwards it. */
export type AnyPlatformEvent<T extends PlatformTypes> = T["events"][keyof T["events"]];

/**
 * Time. Every method returns at once; `timeout`, `frame` and `microtask` return a cancel
 * function. None ever runs its callback before it returns, not even `timeout(callback, 0)`:
 * `Timeout.isStarted()` relies on it.
 */
export interface Scheduler {
	/** Runs `callback` once, after at least `ms` milliseconds; never before it returns. */
	readonly timeout: (callback: () => void, ms: number) => () => void;
	/** Runs `callback` before the next frame is drawn; never before it returns. */
	readonly frame: (callback: () => void) => () => void;
	/**
	 * Runs `callback` after the current synchronous work (never before it returns), before any
	 * `timeout` scheduled after it. No guarantee relative to Svelte's flush or to promises.
	 */
	readonly microtask: (callback: () => void) => () => void;
	/** Milliseconds, on the same clock as the event timestamps the platform passes in. */
	readonly now: () => number;
}

/** Document order. */
export interface OrderService<T extends PlatformTypes> {
	/**
	 * Below 0 when `a` comes first, above 0 when `b` does, 0 when neither (the same handle, or
	 * separate trees). A disconnected handle sorts after a connected one. Synchronous: a platform
	 * without synchronous tree queries answers from an order it recorded at registration.
	 */
	readonly compare: (a: T["element"], b: T["element"]) => number;
	/**
	 * Watches registered elements for a change of order without a registration (a keyed list
	 * reordering its nodes) and calls `moved` once it sees one. Returns the stop. A platform that
	 * can't observe its tree has none, and the order then follows the next registration.
	 */
	readonly observe?: OrderObserver<T> | undefined;
}

/** How a platform watches elements for a move: see {@link OrderService.observe}. */
export type OrderObserver<T extends PlatformTypes = PlatformTypes> = (
	elements: readonly T["element"][],
	moved: () => void,
) => () => void;

/** The element tree, as the platform holds it on core's thread. */
export interface TreeService<T extends PlatformTypes> {
	/**
	 * Whether `node` is `ancestor` or sits inside it, crossing whatever the platform nests
	 * (shadow roots on the web). `false` when either is absent. Synchronous: core asks while it
	 * decides, so a platform answers from the tree it holds.
	 */
	readonly contains: (
		ancestor: T["element"] | null | undefined,
		node: T["element"] | null | undefined,
	) => boolean;
}

/** How a focus move is made. */
export interface FocusOptions {
	/** Whether the focused element shows a focus ring. */
	readonly focusVisible?: boolean | undefined;
	/** Whether the platform keeps the scroll position. */
	readonly preventScroll?: boolean | undefined;
	/** Whether a focused text field selects its text (a field to correct). */
	readonly select?: boolean | undefined;
}

/**
 * Where focus is, as the platform last reported it: one record per platform, which stores read and
 * only the platform writes, through core's `FocusMirror`.
 */
export interface FocusFacts<T extends PlatformTypes = PlatformTypes> {
	/** The focused element; `null` while nothing in the app has focus, or while unsettled. */
	readonly element: T["element"] | null;
	/** Whether the focus shows as keyboard focus (`true` where the platform can't tell). */
	readonly visible: boolean;
	/** Whether the app (the window) has focus; `element` keeps what had focus when it left. */
	readonly appFocused: boolean;
	/**
	 * `false` from a blur that didn't say where focus went until the next focus, or until a 0 ms
	 * wait passes with none. A decision about where focus went waits for it.
	 */
	readonly settled: boolean;
	/** Whether focus is settled on `container` or inside it. */
	readonly within: (container: T["element"] | null | undefined) => boolean;
}

/** One focus move, as a platform reports it to its `FocusMirror`. */
export interface FocusMoveFacts<T extends PlatformTypes = PlatformTypes> {
	readonly element: T["element"] | null;
	readonly visible: boolean;
}

/** What a focus leave is given once, by the group it watches. */
export interface FocusLeaveDeps<T extends PlatformTypes = PlatformTypes> {
	/** The platform's focus record. */
	readonly focus: FocusFacts<T>;
	/** The platform's scheduler: the decision waits a task, for the rest of the move's events. */
	readonly scheduler: Scheduler;
	/** Whether focus, as recorded once settled, is still in the group (window focus included). */
	readonly inside: (focus: FocusFacts<T>) => boolean;
	/**
	 * Given by a group that may hold other controls, whose blur nobody tells it: asked when focus goes on
	 * from one, whether the group still waits to be left.
	 */
	readonly follows?: (() => boolean) | undefined;
}

/** What a `FocusMirror` uses of its platform. */
export interface FocusMirrorDeps<T extends PlatformTypes = PlatformTypes> {
	/** Times the wait after a blur that didn't say where focus went. */
	readonly scheduler: Scheduler;
	/** Answers `within`. */
	readonly tree: TreeService<T>;
	/**
	 * How long, in ms, the record stays unsettled after `left()` before it counts as nothing
	 * focused: a host whose next focus arrives later than that sets it. Default 0.
	 */
	readonly settleWait?: number | undefined;
}

/** Moving focus, where a core decision must act synchronously, and where focus is now. */
export interface FocusService<T extends PlatformTypes> {
	readonly focus: (target: T["element"], options?: FocusOptions) => void;
	/** Where focus is. */
	readonly record: FocusFacts<T>;
}

/**
 * The number formatting options core reads. `Intl.NumberFormatOptions` is assignable; options
 * core doesn't read pass through to the platform untouched.
 */
export interface NumberFormatOptions {
	/** As `Intl.NumberFormat`'s `style`. */
	readonly style?: string | undefined;
	/** As `Intl.NumberFormat`'s `notation`. */
	readonly notation?: string | undefined;
	/** As `Intl.NumberFormat`'s `maximumFractionDigits`. */
	readonly maximumFractionDigits?: number | undefined;
	/** As `Intl.NumberFormat`'s `minimumFractionDigits`. */
	readonly minimumFractionDigits?: number | undefined;
	/** As `Intl.NumberFormat`'s `maximumSignificantDigits`. */
	readonly maximumSignificantDigits?: number | undefined;
	/** As `Intl.NumberFormat`'s `minimumSignificantDigits`. */
	readonly minimumSignificantDigits?: number | undefined;
	/** As `Intl.NumberFormat`'s `roundingMode`. */
	readonly roundingMode?: string | undefined;
}

/**
 * The collation options core reads. `Intl.CollatorOptions` is assignable; options core doesn't
 * read pass through to the platform untouched.
 */
export interface CollatorOptions {
	/** As `Intl.Collator`'s `usage`. */
	readonly usage?: string | undefined;
	/** As `Intl.Collator`'s `sensitivity`. */
	readonly sensitivity?: string | undefined;
	/** As `Intl.Collator`'s `ignorePunctuation`. */
	readonly ignorePunctuation?: boolean | undefined;
}

/** A number formatter (web: `Intl.NumberFormat`). */
export interface NumberFormatter {
	readonly format: (value: number) => string;
	readonly formatToParts: (
		value: number,
	) => readonly { readonly type: string; readonly value: string }[];
}

/** A string collator (web: `Intl.Collator`). */
export interface Collator {
	readonly compare: (a: string, b: string) => number;
}

/** Locale-aware numbers and text. Core never inspects `locales`; it forwards them. */
export interface LocaleService {
	readonly numberFormat: (locales: unknown, options?: NumberFormatOptions) => NumberFormatter;
	readonly collator: (locales: unknown, options?: CollatorOptions) => Collator;
}

/** What a form control asks of the platform's form. */
export interface FormService<T extends PlatformTypes> {
	/** Submits the form that owns `control`, as a submit button would. */
	readonly requestSubmit: (control: T["element"]) => void;
}

/** The platform's events that core forwards without a native one. */
export interface EventService<T extends PlatformTypes> {
	/** The event a change carries when nothing native caused it (a handle call, an unmount). */
	readonly none: () => PlatformEvent<T, typeof REASONS.none>;
}

/**
 * Everything core gets from the platform it runs on. A root part passes its platform to its
 * store's constructor; child stores get it from their parent. Every member is synchronous: the
 * platform pushes facts in with calls, and core never awaits it.
 */

export interface Platform<T extends PlatformTypes = PlatformTypes> {
	readonly scheduler: Scheduler;
	readonly order: OrderService<T>;
	readonly tree: TreeService<T>;
	readonly focus: FocusService<T>;
	readonly locale: LocaleService;
	readonly form: FormService<T>;
	readonly events: EventService<T>;
}

export type ChangeEventDetailsFields<
	Reason extends string,
	CustomProperties extends object,
	T extends PlatformTypes,
> = {
	/** The reason for the event. */
	reason: Reason;
	/** The native event associated with the custom event. */
	event: PlatformEvent<T, Reason>;
	/** Cancels Sohedra from handling the event. */
	cancel: () => void;
	/** Allows the event to propagate in cases where Sohedra will stop the propagation. */
	allowPropagation: () => void;
	/** Indicates whether the event has been canceled. */
	isCanceled: boolean;
	/** Indicates whether the event is allowed to propagate. */
	isPropagationAllowed: boolean;
	/**
	 * The element that triggered the event, if applicable. When a popup closes for a reason that
	 * names no element, such as Escape or an outside press, this is the trigger the popup was opened
	 * from, as long as it's still there. Navigation Menu leaves it unset.
	 */
	trigger: T["element"] | undefined;
} & CustomProperties;

/**
 * Details of a cancelable change on platform `T`: its `event` is the platform's event for the
 * reason, its `trigger` a platform element.
 */
export type ChangeEventDetails<
	Reason extends string,
	CustomProperties extends object,
	T extends PlatformTypes,
> = Reason extends string ? ChangeEventDetailsFields<Reason, CustomProperties, T> & {} : never;

export type GenericEventDetailsFields<
	Reason extends string,
	CustomProperties extends object,
	T extends PlatformTypes,
> = {
	/** The reason for the event. */
	reason: Reason;
	/** The native event associated with the custom event. */
	event: PlatformEvent<T, Reason>;
} & CustomProperties;

/** Details of a generic (non-cancelable) event on platform `T`. */
export type GenericEventDetails<
	Reason extends string,
	CustomProperties extends object,
	T extends PlatformTypes,
> = Reason extends string ? GenericEventDetailsFields<Reason, CustomProperties, T> & {} : never;

/** Why a popup skips its CSS transitions (`data-instant`). */
export type InstantType = "dismiss" | "click" | "focus" | "group" | "trigger-change" | undefined;

/** What an open change tells the popup's interactions. */
export interface OpenChangeDetails<T extends PlatformTypes = PlatformTypes> {
	open: boolean;
	reason: string;
	event: AnyPlatformEvent<T>;
	/** Whether the popup is nested in another popup. */
	nested: boolean;
	trigger: T["element"] | undefined;
}

/** What a watch callback may return: a cleanup to run before the next call and on destroy. */
export type WatchCleanup = void | (() => void);

export type Getters<T extends readonly unknown[]> = { readonly [K in keyof T]: () => T[K] };

export type Unset<T extends readonly unknown[]> = { [K in keyof T]: T[K] | undefined };

export interface WatchOptions {
	/**
	 * Skip the first run: the callback runs only once a source differs from its value when `watch`
	 * was called, and `previous` is that value. Without it the callback also runs on the first
	 * run, with `previous` `undefined`.
	 * @default false
	 */
	lazy?: boolean;
}

export interface WatchFunction {
	<T>(
		source: () => T,
		callback: (value: T, previous: T) => WatchCleanup,
		options: WatchOptions & { lazy: true },
	): void;
	<T>(
		source: () => T,
		callback: (value: T, previous: T | undefined) => WatchCleanup,
		options?: WatchOptions,
	): void;
	<const T extends readonly unknown[]>(
		sources: Getters<T>,
		callback: (values: T, previous: T) => WatchCleanup,
		options: WatchOptions & { lazy: true },
	): void;
	<const T extends readonly unknown[]>(
		sources: Getters<T>,
		callback: (values: T, previous: Unset<T>) => WatchCleanup,
		options?: WatchOptions,
	): void;
}

export type AnyCallback = (value: unknown, previous: unknown) => WatchCleanup;

export interface DefinedContext<T> {
	/**
	 * Reads the context. `part` is the reader's public name (`Popover.Title`), which the error
	 * names when no provider set the context.
	 */
	get(part: string): T;
	/** Reads the context, or `fallback` when it isn't set. */
	getOr<F>(fallback: F): T | F;
	/** Sets the context for the current component's descendants. */
	set(value: T): T;
}

/**
 * A context with a value outside any provider, its fallback (`F`, a null object or a default):
 * a part that may sit outside a provider reads `current()`, one that must sit inside reads `get`.
 */
export interface DefaultedContext<T, F = T> {
	/**
	 * Reads the context. `part` is the reader's public name (`Field.Label`), which the error names
	 * when no provider set the context.
	 */
	get(part: string): T;
	/** Reads the context: the nearest provider's value, else the fallback. */
	current(): T | F;
	/** Sets the context for the current component's descendants. */
	set(value: T): T;
}

/** What a context with a fallback is defined with. */
export interface DefinedContextOptions<F> {
	/** The value a part reads outside any provider: a null object or a default. */
	readonly fallback: F;
}

export type Listener = (data: never) => void;

/** What a controllable value is given once. */
export interface ControllableDeps<T> {
	/** The `$bindable` prop: the value while it isn't `undefined`. */
	readonly source: Bound<T | undefined>;
	/** The default when the source is `undefined`. Read untracked, except by the dev warning. */
	default: () => T;
	/** The component name in warnings, e.g. `Switch`. */
	name: string;
	/** The state name in warnings, e.g. `checked`. */
	state: string;
	/**
	 * Whether an unset binding takes the initial value, as a native `bind:checked` does. A value
	 * the parent reads only through its callback (a drawer's snap point) leaves it alone.
	 * @default true
	 */
	writeInitial?: boolean | undefined;
}

export interface Cancelable {
	readonly isCanceled: boolean;
}

/** The value a slot names before its first effects run, so the server renders it too. */
export interface ClaimedValueReserve<T> {
	/** The value the part that takes it renders: its default id. */
	readonly reserved: T;
	/**
	 * Whether the slot names `reserved` while no part has taken it, as when its part renders after
	 * the element that names it. Read while rendering, on the server too.
	 * @default () => false
	 */
	readonly expected?: (() => boolean) | undefined;
}

/** The reserved value a part took, until it gives it back. */
export interface ClaimReservation<T> {
	/** The reserved value: the part's default id. */
	readonly value: T;
	/** Names `value` before the slot's first effects run, or nothing (`undefined`). */
	assume(value: T | undefined): void;
	/** Claims the slot, as {@link ClaimedValue.claim} does. */
	claim(token: object, value: T): () => void;
	/** Gives the reserved value back, for the next part. */
	release(): void;
}

/** What a part claims a value on: a {@link ClaimedValue}, or a list that one fronts. */
export interface ClaimSlot<T> {
	/** Claims `value` for `token`. Returns the release function. */
	claim(token: object, value: T): () => void;
	/** Takes the slot's reserved value for one part, when it has one. */
	reserve?(): ClaimReservation<T> | undefined;
}

/** A point in the platform's layout coordinates (web: CSS pixels from the viewport's corner). */
export interface Point {
	readonly x: number;
	readonly y: number;
}

/** A rectangle in the platform's layout coordinates. */
export interface Rect {
	readonly x: number;
	readonly y: number;
	readonly width: number;
	readonly height: number;
}

/** What a popup is anchored to: an element, a point (the pointer) or a rectangle (a text line). */
export type Anchor<T extends PlatformTypes = PlatformTypes> =
	| { readonly element: T["element"] }
	| { readonly point: Point }
	| { readonly rect: Rect };

/**
 * The event types core interprets, in web spelling: a platform maps its interactions onto them
 * (a tap that presses a trigger is `click`) and passes `undefined` for others. `mousedown` starts
 * a press, `mouseenter`/`mousemove` hover, `imperative-action` is a handle's change.
 */
export type InteractionEventType =
	| "click"
	| "mousedown"
	| "keydown"
	| "keyup"
	| "mouseenter"
	| "mousemove"
	| "imperative-action";

/**
 * The pointing device of a pointer interaction, spelled as on the web: core's vocabulary, not a
 * platform's native names. A platform maps its device onto it (a finger is `touch`); `""` is a
 * device it can't tell, which core treats like a mouse where it asks whether one is mouse-like.
 */
export type PointerType = "mouse" | "pen" | "touch" | "";

/** The kind of input that opened or closed a popup: a pointer type, or the keyboard. */
export type InteractionType = PointerType | "keyboard";

/** A key press, with W3C `key` values. */
export interface KeyFacts {
	readonly key: string;
	readonly shiftKey: boolean;
	readonly ctrlKey: boolean;
	readonly altKey: boolean;
	readonly metaKey: boolean;
	/** Whether an input method is composing text (the key belongs to the composition). */
	readonly composing: boolean;
}

/** One sample of a pointer or touch gesture. `time` is on the scheduler's clock (`now()`). */
export interface GestureSample {
	readonly x: number;
	readonly y: number;
	readonly time: number;
}

export type SohedraEventReasons = typeof REASONS;

export type SohedraEventReason = SohedraEventReasons[keyof SohedraEventReasons];

/** How a control counts its user's changes. */
export interface UserChangesOptions {
	/**
	 * Whether the changes are also committed (a range input's release): an input then announces
	 * each change as it happens and each commit separately.
	 * @default false
	 */
	readonly commits?: boolean | undefined;
}
