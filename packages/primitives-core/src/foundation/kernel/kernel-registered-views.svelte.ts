// The views children registered with their parent: a child registers what the parent reads of it
// from its `connect()` and gets its release back; the parent derives from the list.

/** The views children registered with a parent, while they are connected. */
export class RegisteredViews<V> {
	#views: readonly V[] = $state.raw([]);

	/** The registered views, oldest first. */
	get all(): readonly V[] {
		return this.#views;
	}

	/** Registers `view` until the returned release is called. */
	register = (view: V): (() => void) => {
		this.#views = [...this.#views, view];
		return () => {
			this.#views = this.#views.filter((registered) => registered !== view);
		};
	};
}
