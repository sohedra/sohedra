import { gesturesIn } from "../../shared/elements/gestures.ts";
import type {
	GestureJson,
	GestureStateManager,
	GestureType,
} from "../../shared/elements/gestures.ts";
import { handOver, Listener } from "../functions/main-thread-function.ts";
import type { Runnable } from "../functions/main-thread-function.ts";
import type { ElementFunctions, GestureState, EngineElement } from "../lynx/element-functions.ts";
import type { Flattening } from "./flattening.ts";

export type DetectorsLynx = Pick<
	ElementFunctions,
	"__GetElementUniqueID" | "__RemoveGestureDetector" | "__SetGestureDetector"
>;

/** A gesture of an element as Lynx has it. */
interface Detector {
	/** All of it but its functions, as text: Lynx gets it again only when this differs. */
	readonly shape: string;
	readonly listeners: ReadonlyMap<string, GestureListener>;
}

/** The ids Lynx has gestures by, for the id of a gesture. */
type Links = Map<number, Set<number>>;

interface Link {
	/** The id of a gesture. */
	readonly id: number;
	/** The id Lynx has an element's gesture by. */
	readonly place: number;
}

class ElementGestures {
	readonly uid: number;
	gestures: readonly GestureJson<Runnable>[] = [];
	/** Lynx runs one gesture of a kind on an element (`BaseGestureHandler.convertToGestureHandler`). */
	readonly detectors = new Map<GestureType, Detector>();

	constructor(uid: number) {
		this.uid = uid;
	}
}

/**
 * The gestures on one run's elements. Lynx starts all gestures of an element over when it gets one
 * again, which ends a drag, so a change of only their functions stays here.
 *
 * @workaround gesture-restart kind=lynx-gap delete-when="a gesture set again doesn't end the one that runs"
 */
export class Detectors {
	private readonly lynx: DetectorsLynx;
	private readonly flattening: Flattening;
	private readonly elements = new Map<EngineElement, ElementGestures>();
	/** Where each gesture is, by its id: the ids Lynx has it by. */
	private readonly places: Links = new Map();
	/**
	 * Those that name a gesture in `simultaneousWith`: Lynx asks only the inner one of the two.
	 *
	 * @workaround gesture-simultaneous kind=lynx-bug delete-when="Lynx asks both gestures of the two"
	 */
	private readonly partners: Links = new Map();
	private readonly changed = new Set<EngineElement>();
	/** The gestures whose places or partners changed since the last `update`, by id. */
	private readonly moved = new Set<number>();

	constructor(lynx: DetectorsLynx, flattening: Flattening) {
		this.lynx = lynx;
		this.flattening = flattening;
	}

	/** Has `element` run the gestures `value` has, if any, from the next `update`. */
	set(element: EngineElement, value: unknown): void {
		const gestures = gesturesIn<Runnable>(value);
		const own =
			this.elements.get(element) ?? new ElementGestures(this.lynx.__GetElementUniqueID(element));
		this.elements.set(element, own);
		this.place(own, gestures);
		this.changed.add(element);
	}

	/** Gives Lynx what changed. A gesture may name one that the same patch puts on a later element. */
	update(): void {
		if (this.moved.size > 0) {
			for (const [element, { gestures }] of this.elements) {
				if (gestures.some((gesture) => concernsAny(gesture, this.moved))) {
					this.changed.add(element);
				}
			}
			this.moved.clear();
		}
		for (const element of this.changed) {
			const own = this.elements.get(element);
			if (own !== undefined) {
				this.apply(element, own);
			}
		}
		this.changed.clear();
	}

	/** `element` is off the page. */
	drop(element: EngineElement): void {
		const own = this.elements.get(element);
		if (own === undefined) return;
		for (const detector of own.detectors.values()) {
			letGo(detector);
		}
		this.place(own, []);
		this.elements.delete(element);
	}

	/** Notes that `own` has `gestures` now. What that relates to another is given to Lynx again. */
	private place(own: ElementGestures, gestures: readonly GestureJson<Runnable>[]): void {
		this.relink(this.places, placesIn(own, own.gestures), placesIn(own, gestures));
		this.relink(this.partners, partnersIn(own, own.gestures), partnersIn(own, gestures));
		own.gestures = gestures;
	}

	/** Has `links`, which had `before` of one element, have `after` in place of it. */
	private relink(links: Links, before: readonly Link[], after: readonly Link[]): void {
		for (const link of before) {
			if (includes(after, link)) continue;
			const places = links.get(link.id);
			places?.delete(link.place);
			if (places?.size === 0) {
				links.delete(link.id);
			}
			this.moved.add(link.id);
		}
		for (const link of after) {
			if (includes(before, link)) continue;
			const places = links.get(link.id) ?? new Set();
			links.set(link.id, places.add(link.place));
			this.moved.add(link.id);
		}
	}

	private apply(element: EngineElement, own: ElementGestures): void {
		const kept = new Set(own.gestures.map(({ type }) => type));
		for (const [type, detector] of own.detectors) {
			if (!kept.has(type)) {
				letGo(detector);
				own.detectors.delete(type);
				this.lynx.__RemoveGestureDetector(element, lynxId(own, type));
			}
		}
		if (own.gestures.length === 0) {
			this.elements.delete(element);
			return;
		}
		// Only an element with a UI of its own gets touches.
		this.flattening.hold(element);
		for (const gesture of own.gestures) {
			this.detect(element, own, gesture);
		}
	}

	private detect(
		element: EngineElement,
		own: ElementGestures,
		gesture: GestureJson<Runnable>,
	): void {
		const { type, config, callbacks } = gesture;
		const id = lynxId(own, type);
		const partners = this.partners.get(gesture.id) ?? [];
		const relations = {
			waitFor: this.placesOf(gesture.waitFor),
			simultaneous: [...new Set([...this.placesOf(gesture.simultaneousWith), ...partners])],
			continueWith: this.placesOf(gesture.continueWith),
		};
		const shape = JSON.stringify([config, Object.keys(callbacks), relations]);
		const before = own.detectors.get(type);
		for (const [name, { run }] of before?.listeners ?? []) {
			handOver(run, callbacks[name] ?? null);
		}
		if (before?.shape === shape) {
			for (const [name, listener] of before.listeners) {
				listener.run = callbacks[name] ?? null;
			}
			return;
		}
		const listeners = new Map<string, GestureListener>();
		for (const [name, run] of Object.entries(callbacks)) {
			listeners.set(name, new GestureListener(run, element, id));
		}
		own.detectors.set(type, { shape, listeners });
		const heard = [...listeners].map(([name, callback]) => ({ name, callback }));
		this.lynx.__SetGestureDetector(element, id, type, { config, callbacks: heard }, relations);
	}

	/** The ids Lynx has the gestures `ids` by: one for each element a gesture is on. */
	private placesOf(ids: readonly number[]): number[] {
		return ids.flatMap((id) => [...(this.places.get(id) ?? [])]);
	}
}

/**
 * The id Lynx has an element's gesture of the kind `type` by. Another gesture of the kind gets the
 * same one: Android learns an element's ids only once (`GestureArenaManager.addMember`).
 */
function lynxId({ uid }: ElementGestures, type: GestureType): number {
	return uid * 8 + type;
}

function placesIn(own: ElementGestures, gestures: readonly GestureJson<Runnable>[]): Link[] {
	return gestures.map(({ id, type }) => ({ id, place: lynxId(own, type) }));
}

function partnersIn(own: ElementGestures, gestures: readonly GestureJson<Runnable>[]): Link[] {
	return gestures.flatMap(({ type, simultaneousWith }) => {
		return simultaneousWith.map((id) => ({ id, place: lynxId(own, type) }));
	});
}

function includes(links: readonly Link[], { id, place }: Link): boolean {
	return links.some((link) => link.id === id && link.place === place);
}

/** Whether `gesture` is, or relates to, one of those with the ids `others`. */
function concernsAny(gesture: GestureJson<Runnable>, others: ReadonlySet<number>): boolean {
	const { id, waitFor, simultaneousWith, continueWith } = gesture;
	return [id, ...waitFor, ...simultaneousWith, ...continueWith].some((each) => others.has(each));
}

/** Nothing runs the detector's functions anymore. */
function letGo({ listeners }: Detector): void {
	for (const { run } of listeners.values()) {
		handOver(run, null);
	}
}

/** What Lynx gives a gesture's function with the event (`Utils::CreateGestureManager`). */
type LynxGestureManager = Required<
	Pick<ElementFunctions, "__ConsumeGesture" | "__SetGestureState">
>;

/** What Lynx holds for one callback of an element's gesture, and gives back with each event. */
class GestureListener extends Listener {
	private readonly element: EngineElement;
	private readonly id: number;

	constructor(run: Runnable, element: EngineElement, id: number) {
		super();
		this.run = run;
		this.element = element;
		this.id = id;
	}

	override state(manager: unknown): GestureStateManager {
		const { element, id } = this;
		// Boundary: Lynx gives its manager with every event of a gesture.
		const lynx = manager as LynxGestureManager;
		const set = (state: GestureState): void => lynx.__SetGestureState(element, id, state);
		return {
			active: () => set(1),
			fail: () => set(2),
			end: () => set(3),
			consumeGesture: (consume) => lynx.__ConsumeGesture(element, id, { inner: true, consume }),
			interceptGesture: (consume) => {
				lynx.__ConsumeGesture(element, id, { inner: false, consume });
			},
		};
	}
}
