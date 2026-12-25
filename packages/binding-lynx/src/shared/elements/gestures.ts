import type { MainThreadElement, MainThreadFunction } from "../main-thread-function.ts";
import { isMainThreadFunction } from "../main-thread-function.ts";

/** Where the finger is, in pixels. */
export interface TouchParams {
	/** On the element. */
	readonly x: number;
	readonly y: number;
	/** On the page. */
	readonly pageX: number;
	readonly pageY: number;
	/** In Lynx's view. */
	readonly clientX: number;
	readonly clientY: number;
}

/** How far the gesture's element is scrolled. */
export interface ScrollParams {
	readonly scrollX: number;
	readonly scrollY: number;
	readonly isAtStart: boolean;
	readonly isAtEnd: boolean;
}

/** How far the element is scrolled, and by how much since the last event. */
export interface ScrollDeltaParams extends ScrollParams {
	readonly deltaX: number;
	readonly deltaY: number;
}

export interface GestureEvent<Params> {
	/** The callback's name: `onUpdate`. */
	readonly type: string;
	readonly timestamp: number;
	/** The gesture's element, as `currentTarget` is: Lynx doesn't say which one in it was touched. */
	readonly target: MainThreadElement;
	readonly currentTarget: MainThreadElement;
	readonly params: Params;
}

/** Decides for the callback's own gesture, in place of Lynx. */
export interface GestureStateManager {
	/** Recognizes the gesture, so those that compete with it fail. */
	active(): void;
	/** Gives the touch to the gestures that compete with it. */
	fail(): void;
	/** Ends the gesture. */
	end(): void;
	/** Whether the gesture's `<scroll-view>` or `<list>` scrolls itself. */
	consumeGesture(consume: boolean): void;
	/** Whether the touch is kept from what is around Lynx's view. */
	interceptGesture(intercept: boolean): void;
}

/** A gesture's main-thread function: its body starts with `"main thread"`. */
export type GestureCallback<Params> = (
	event: GestureEvent<Params>,
	state: GestureStateManager,
) => void;

export interface GestureRelations {
	/** Gestures that may run at the same time, on elements around or inside this one's. */
	readonly simultaneousWith?: readonly Gesture[];
	/** Gestures that must fail before this one starts. */
	readonly waitFor?: readonly Gesture[];
	/** Gestures that get the touch when this one is over. */
	readonly continueWith?: readonly Gesture[];
}

/** The callbacks every gesture has, whether Lynx recognizes it or not. */
export interface TouchCallbacks extends GestureRelations {
	readonly onTouchesDown?: GestureCallback<TouchParams>;
	readonly onTouchesMove?: GestureCallback<TouchParams>;
	readonly onTouchesUp?: GestureCallback<TouchParams>;
	readonly onTouchesCancel?: GestureCallback<TouchParams>;
}

export interface PanGestureOptions extends TouchCallbacks {
	/** How far the finger moves, in pixels, before the pan starts: 0 by default. */
	readonly minDistance?: number;
	/** A finger went down. */
	readonly onBegin?: GestureCallback<TouchParams & ScrollParams>;
	/** The finger moved far enough. */
	readonly onStart?: GestureCallback<TouchParams & ScrollParams>;
	readonly onUpdate?: GestureCallback<TouchParams & ScrollParams>;
	/** The gesture is over, also when it never started. */
	readonly onEnd?: GestureCallback<TouchParams & ScrollParams>;
}

export interface TapGestureOptions extends TouchCallbacks {
	/** The longest tap, in milliseconds: 500 by default. */
	readonly maxDuration?: number;
	/** How far the finger may move, in pixels: 10 by default. */
	readonly maxDistance?: number;
	/** A finger went down. */
	readonly onBegin?: GestureCallback<TouchParams>;
	/** It was a tap. Android doesn't say where: `onBegin` has that. */
	readonly onStart?: GestureCallback<Partial<TouchParams>>;
	/** The gesture is over, also when it was no tap. */
	readonly onEnd?: GestureCallback<Partial<TouchParams>>;
}

export interface LongPressGestureOptions extends TouchCallbacks {
	/** The shortest press, in milliseconds: 500 by default. */
	readonly minDuration?: number;
	/** How far the finger may move, in pixels: 10 by default. */
	readonly maxDistance?: number;
	/** A finger went down. */
	readonly onBegin?: GestureCallback<TouchParams>;
	/** The finger was down long enough. */
	readonly onStart?: GestureCallback<TouchParams>;
	/** The gesture is over, also when it never started. Android doesn't say where. */
	readonly onEnd?: GestureCallback<Partial<TouchParams>>;
}

export interface FlingGestureOptions extends TouchCallbacks {
	/** The finger went up. */
	readonly onBegin?: GestureCallback<ScrollDeltaParams>;
	/** It was fast enough for a fling. */
	readonly onStart?: GestureCallback<ScrollDeltaParams>;
	/** Each frame of the fling, with how far it goes in it. */
	readonly onUpdate?: GestureCallback<ScrollDeltaParams>;
	readonly onEnd?: GestureCallback<ScrollDeltaParams>;
}

export interface DefaultScrollGestureOptions extends TouchCallbacks {
	/** How far one move goes, in pixels, before the touch is no tap: 3 by default. Android only. */
	readonly tapSlop?: number;
	readonly onBegin?: GestureCallback<ScrollDeltaParams>;
	/** The element scrolled. */
	readonly onUpdate?: GestureCallback<ScrollDeltaParams>;
	readonly onEnd?: GestureCallback<ScrollDeltaParams>;
}

export type NativeGestureOptions = Omit<PanGestureOptions, "minDistance">;

/** Lynx's numbers for the gestures it has (`GestureType` in `core/public/gesture_handler.h`). */
export const GestureType = {
	Pan: 0,
	Fling: 1,
	Default: 2,
	Tap: 3,
	LongPress: 4,
	Native: 7,
} as const;

export type GestureType = (typeof GestureType)[keyof typeof GestureType];

const CALLBACKS = [
	"onBegin",
	"onStart",
	"onUpdate",
	"onEnd",
	"onTouchesDown",
	"onTouchesMove",
	"onTouchesUp",
	"onTouchesCancel",
] as const;

export type GestureCallbackName = (typeof CALLBACKS)[number];

// The character keeps an app's own objects from being taken for gestures.
const GESTURES = "\uE000gestures";

/** One gesture as it crosses to the main thread; there its callbacks are functions that run. */
export interface GestureJson<Callback = MainThreadFunction> {
	readonly id: number;
	readonly type: GestureType;
	readonly config: object;
	readonly callbacks: Readonly<Record<string, Callback>>;
	/** The ids of other gestures. */
	readonly waitFor: readonly number[];
	readonly simultaneousWith: readonly number[];
	readonly continueWith: readonly number[];
}

export interface GesturesJson<Callback = MainThreadFunction> {
	readonly [GESTURES]: readonly GestureJson<Callback>[];
}

/** What a composition adds to the relations of a gesture in it. */
interface Around {
	readonly waitFor: readonly number[];
	readonly simultaneousWith: readonly number[];
}

const ALONE: Around = { waitFor: [], simultaneousWith: [] };

// A gesture's relations name others by id. Both threads make an app's gestures in the same order.
let nextId = 1;

/** One of the gestures that Lynx runs for a gesture. */
interface Single {
	readonly id: number;
	readonly name: string;
}

/** A gesture for an element's `main-thread:gesture`. */
export abstract class Gesture {
	/** The gestures Lynx runs for it. */
	protected abstract readonly singles: readonly Single[];

	/** The gestures Lynx runs for it, with the relations of the compositions around. */
	protected abstract within(around: Around): readonly GestureJson[];

	protected toJSON(): GesturesJson {
		return { [GESTURES]: this.within(ALONE) };
	}

	// Only this class may read what is protected of any gesture.
	protected static singlesOf(gestures: readonly Gesture[]): readonly Single[] {
		return gestures.flatMap(({ singles }) => singles);
	}

	protected static idsOf(gestures: readonly Gesture[] = []): number[] {
		return Gesture.singlesOf(gestures).map(({ id }) => id);
	}

	protected static jsonOf(gesture: Gesture, around: Around): readonly GestureJson[] {
		return gesture.within(around);
	}
}

type SingleGestureOptions = GestureRelations &
	Readonly<Partial<Record<GestureCallbackName, unknown>>>;

/** A gesture that Lynx runs itself. Its options are read each time it is sent, as they are then. */
abstract class SingleGesture extends Gesture {
	protected readonly singles: readonly Single[];
	private readonly id: number = nextId++;
	private readonly name: string;
	private readonly type: GestureType;
	private readonly given: SingleGestureOptions;

	protected constructor(name: string, type: GestureType, options: SingleGestureOptions) {
		super();
		this.singles = [{ id: this.id, name }];
		this.name = name;
		this.type = type;
		this.given = options;
	}

	/**
	 * Every option with its default: iOS takes a missing one for 0.
	 *
	 * @workaround gesture-defaults kind=lynx-bug delete-when="Lynx on iOS has its own defaults for a gesture's missing options"
	 */
	protected abstract config(): object;

	protected within(around: Around): readonly GestureJson[] {
		const { waitFor, simultaneousWith, continueWith } = this.given;
		const json = {
			id: this.id,
			type: this.type,
			config: this.config(),
			callbacks: this.callbacks(),
			waitFor: [...Gesture.idsOf(waitFor), ...around.waitFor],
			simultaneousWith: [...Gesture.idsOf(simultaneousWith), ...around.simultaneousWith],
			continueWith: Gesture.idsOf(continueWith),
		};
		return [json];
	}

	private callbacks(): Record<string, MainThreadFunction> {
		const callbacks: Record<string, MainThreadFunction> = {};
		for (const name of CALLBACKS) {
			const callback = this.given[name];
			if (callback === undefined) continue;
			if (!isMainThreadFunction(callback)) {
				throw new TypeError(
					`${this.name}: ${name} runs on the main thread. Start its body with "main thread".`,
				);
			}
			callbacks[name] = callback;
		}
		return callbacks;
	}
}

/** The finger drags. */
export class PanGesture extends SingleGesture {
	private readonly options: PanGestureOptions;

	constructor(options: PanGestureOptions = {}) {
		super("PanGesture", GestureType.Pan, options);
		this.options = options;
	}

	protected config(): object {
		return { minDistance: this.options.minDistance ?? 0 };
	}
}

/** The finger goes down and soon up again, in one place. */
export class TapGesture extends SingleGesture {
	private readonly options: TapGestureOptions;

	constructor(options: TapGestureOptions = {}) {
		super("TapGesture", GestureType.Tap, options);
		this.options = options;
	}

	protected config(): object {
		const { maxDuration = 500, maxDistance = 10 } = this.options;
		return { maxDuration, maxDistance };
	}
}

/** The finger stays down in one place. */
export class LongPressGesture extends SingleGesture {
	private readonly options: LongPressGestureOptions;

	constructor(options: LongPressGestureOptions = {}) {
		super("LongPressGesture", GestureType.LongPress, options);
		this.options = options;
	}

	protected config(): object {
		const { minDuration = 500, maxDistance = 10 } = this.options;
		return { minDuration, maxDistance };
	}
}

/** The finger goes up while it moves fast: the gesture runs on as its speed goes down. */
export class FlingGesture extends SingleGesture {
	constructor(options: FlingGestureOptions = {}) {
		super("FlingGesture", GestureType.Fling, options);
	}

	protected config(): object {
		return {};
	}
}

/** The scrolling a `<scroll-view>` or `<list>` does itself, to hear of it or to relate others to it. */
export class DefaultScrollGesture extends SingleGesture {
	private readonly options: DefaultScrollGestureOptions;

	constructor(options: DefaultScrollGestureOptions = {}) {
		super("DefaultScrollGesture", GestureType.Default, options);
		this.options = options;
	}

	protected config(): object {
		return { tapSlop: this.options.tapSlop ?? 3 };
	}
}

/** A pan that also competes with the platform's own gestures around Lynx's view. */
export class NativeGesture extends SingleGesture {
	constructor(options: NativeGestureOptions = {}) {
		super("NativeGesture", GestureType.Native, options);
	}

	protected config(): object {
		return {};
	}
}

/** Several gestures on one element. */
abstract class ComposedGesture extends Gesture {
	protected readonly singles: readonly Single[];
	protected readonly members: readonly Gesture[];

	constructor(...members: readonly Gesture[]) {
		super();
		this.members = members;
		this.singles = Gesture.singlesOf(members);
		const names = new Set<string>();
		for (const { name } of this.singles) {
			if (names.has(name)) {
				throw new Error(
					`Two ${name}s are on one element, where Lynx runs one of a kind. Put one on an element around or inside it.`,
				);
			}
			names.add(name);
		}
	}

	/** What the composition means for its member at `index`. */
	protected abstract between(index: number): Around;

	protected within(around: Around): readonly GestureJson[] {
		return this.members.flatMap((member, index) => {
			const between = this.between(index);
			return Gesture.jsonOf(member, {
				waitFor: [...around.waitFor, ...between.waitFor],
				simultaneousWith: [...around.simultaneousWith, ...between.simultaneousWith],
			});
		});
	}
}

/** Of these gestures, only the first that Lynx recognizes runs. */
export class RaceGesture extends ComposedGesture {
	protected between(): Around {
		return ALONE;
	}
}

/** These gestures may all run at the same time. */
export class SimultaneousGesture extends ComposedGesture {
	protected between(index: number): Around {
		const others = this.members.filter((_, other) => other !== index);
		return { waitFor: [], simultaneousWith: Gesture.idsOf(others) };
	}
}

/** Of these gestures one runs: each waits for all before it to fail. */
export class ExclusiveGesture extends ComposedGesture {
	protected between(index: number): Around {
		return { waitFor: Gesture.idsOf(this.members.slice(0, index)), simultaneousWith: [] };
	}
}

export function isGesture(value: unknown): value is Gesture {
	return value instanceof Gesture;
}

export function isGesturesJson(value: unknown): value is GesturesJson {
	return typeof value === "object" && value !== null && GESTURES in value;
}

/** The gestures in what the main thread read; any other value has none. */
export function gesturesIn<Callback>(value: unknown): readonly GestureJson<Callback>[] {
	if (!isGesturesJson(value)) return [];
	// Boundary: on the main thread the callbacks were read as functions.
	return value[GESTURES] as readonly GestureJson<never>[];
}
