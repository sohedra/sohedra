// Where focus is, kept in core: the platform pushes each focus move, and stores read it.
import { Timeout } from "./kernel-timeout.js";
import type {
	FocusFacts,
	FocusMirrorDeps,
	FocusMoveFacts,
	PlatformTypes,
	TreeService,
} from "./kernel-types.js";

/**
 * A platform's focus record, held in core: nothing focused until the platform's first push. Only
 * the platform writes it, and it writes each move in the same task as the event's own handlers,
 * before that task's microtasks run: stores read the record a microtask or a task after an event.
 * A host that can't say where focus went calls `left()`, then `moved()` once it knows.
 */
export class FocusMirror<T extends PlatformTypes = PlatformTypes> implements FocusFacts<T> {
	readonly #tree: TreeService<T>;
	readonly #settle: Timeout;
	readonly #settleWait: number;
	#element: T["element"] | null = $state.raw(null);
	#visible = $state(false);
	#appFocused = $state(true);
	#settled = $state(true);

	constructor(deps: FocusMirrorDeps<T>) {
		this.#tree = deps.tree;
		this.#settle = new Timeout(deps.scheduler);
		this.#settleWait = deps.settleWait ?? 0;
	}

	get element(): T["element"] | null {
		return this.#element;
	}

	get visible(): boolean {
		return this.#visible;
	}

	get appFocused(): boolean {
		return this.#appFocused;
	}

	get settled(): boolean {
		return this.#settled;
	}

	within = (container: T["element"] | null | undefined): boolean =>
		this.#settled && this.#tree.contains(container, this.#element);

	/** The platform saw focus move to `element` (`null`: to nothing). */
	moved = (move: FocusMoveFacts<T>): void => {
		this.#settle.clear();
		this.#element = move.element;
		this.#visible = move.visible;
		this.#settled = true;
	};

	/** The app (the window, or the app on a phone) gained or lost focus; the element keeps it. */
	appFocusChanged = (focused: boolean): void => {
		this.#appFocused = focused;
	};

	/**
	 * Focus left an element and the platform can't say where it went: unsettled until the next
	 * move, or until `settleWait` passes with none, when nothing has focus.
	 */
	left = (): void => {
		this.#element = null;
		this.#visible = false;
		this.#settled = false;
		this.#settle.start(this.#settleWait, () => (this.#settled = true));
	};
}
