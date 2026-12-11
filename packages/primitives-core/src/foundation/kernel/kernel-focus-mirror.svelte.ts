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
 * A platform's focus record, held in core: nothing focused until the platform's first push, so the
 * server and the first client render read the same. Only the platform writes it.
 */
export class FocusMirror<T extends PlatformTypes = PlatformTypes> implements FocusFacts<T> {
	readonly #tree: TreeService<T>;
	readonly #settle: Timeout;
	#element: T["element"] | null = $state.raw(null);
	#visible = $state(false);
	#appFocused = $state(true);
	#settled = $state(true);

	constructor(deps: FocusMirrorDeps<T>) {
		this.#tree = deps.tree;
		this.#settle = new Timeout(deps.scheduler);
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

	/** The platform saw focus move, or the app gain or lose focus. */
	moved = (move: FocusMoveFacts<T>): void => {
		this.#settle.clear();
		this.#element = move.element;
		this.#visible = move.visible;
		this.#appFocused = move.appFocused;
		this.#settled = true;
	};

	/**
	 * Focus left an element and the platform can't say where it went: unsettled until the next
	 * move, or until a 0 ms wait passes with none, when nothing has focus.
	 */
	left = (): void => {
		this.#element = null;
		this.#visible = false;
		this.#settled = false;
		this.#settle.start(0, () => (this.#settled = true));
	};
}
