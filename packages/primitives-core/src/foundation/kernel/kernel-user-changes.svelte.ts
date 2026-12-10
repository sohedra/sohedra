// A control's count of its user's accepted changes, which the platform's native inputs announce.

/** How a control counts its user's changes. */
export interface UserChangesOptions {
	/**
	 * Whether the changes are also committed (a range input's release): an input then announces
	 * each change as it happens and each commit separately.
	 * @default false
	 */
	readonly commits?: boolean | undefined;
}

/**
 * The user's accepted changes to a control (a key, a press, a drag, an entry): each one counts,
 * and the platform's input announces it as a native field's own edit. A value the app sets counts
 * nothing. Where a control has several inputs, a change names the ones it moved.
 */
export class UserChanges {
	/** Whether changes are announced apart from their commits. */
	readonly hasCommits: boolean;
	#count = $state(0);
	#commits = $state(0);
	// Nothing renders these: the inputs the latest change moved, the ones the changes since the
	// last commit moved, and the ones the latest commit carried.
	#moved: readonly number[] = [];
	#uncommitted = new Set<number>();
	#committed: readonly number[] = [];

	constructor(options: UserChangesOptions = {}) {
		this.hasCommits = options.commits ?? false;
	}

	/** How many of the user's changes were accepted. */
	get count(): number {
		return this.#count;
	}

	/** How many commits carried accepted changes. */
	get commits(): number {
		return this.#commits;
	}

	/** Whether the latest change moved the input at `index`. */
	isMoved(index: number): boolean {
		return this.#moved.includes(index);
	}

	/** Whether the latest commit carried a change of the input at `index`. */
	isCommitted(index: number): boolean {
		return this.#committed.includes(index);
	}

	/** A change of the user's was accepted; `moved` names the inputs it moved, if there are several. */
	record = (moved: readonly number[] = []): void => {
		this.#moved = moved;
		for (const index of moved) {
			this.#uncommitted.add(index);
		}
		this.#count += 1;
	};

	/** The changes since the last commit are committed: counted when they moved an input. */
	commit = (): void => {
		if (this.#uncommitted.size === 0) {
			return;
		}
		this.#committed = [...this.#uncommitted];
		this.#uncommitted.clear();
		this.#commits += 1;
	};
}
