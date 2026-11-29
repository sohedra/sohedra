import { untrack } from "svelte";

import type { PlatformTypes } from "../../foundation/kernel/index.js";
import { type ParentStatus, parentPress } from "./checkbox-group-rules.js";
import type { CheckboxGroupChangeEventDetails } from "./checkbox-group-types.js";

/** What a parent checkbox reads of its group, live. */
export interface CheckboxGroupParentView<T extends PlatformTypes> {
	/** Every checkbox value in the group (the `allValues` prop). */
	readonly allValues: readonly string[] | undefined;
	/** The group's current value. */
	readonly value: readonly string[];
	/** Proposes a new group value; the details say whether it was canceled. */
	setValue(value: string[], details: CheckboxGroupChangeEventDetails<T>): boolean;
}

/** What a parent checkbox's coordination is given once. */
export interface CheckboxGroupParentStoreDeps<T extends PlatformTypes> {
	/** The group that owns the parent checkbox. */
	readonly group: CheckboxGroupParentView<T>;
}

const EMPTY: readonly string[] = [];

/** Whether two values hold the same items, in any order. */
function haveSameValues(a: readonly string[], b: readonly string[]): boolean {
	return a.length === b.length && a.every((value) => b.includes(value));
}

/**
 * A parent checkbox's coordination with its children: whether it shows checked or mixed, which
 * values a press on it selects (cycling through all, none and the user's own selection), the ids
 * it controls, and the children's disabled states.
 */
export class CheckboxGroupParentStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #group: CheckboxGroupParentView<T>;

	// 2. Owned objects
	// Bookkeeping nothing renders: the selection the user made through the children, restored by
	// the mixed step of the cycle, the value the cycle last proposed, and the children's disabled
	// states by value, read on a press.
	#userSelection: readonly string[];
	#lastValue: readonly string[];
	readonly #disabledStates = new Map<string, boolean>();
	/** The rendered ids of the children by value, in registration order. */
	readonly #childIds = new Map<string, readonly string[]>();
	#childIdsVersion = $state(0);
	#status: ParentStatus = $state("mixed");

	// 3. Public state. `$derived.by` because `#group` is assigned in the constructor.
	readonly #allValues = $derived.by(() => this.#group.allValues ?? EMPTY);
	/** Whether every child is checked. */
	readonly checked: boolean = $derived.by(
		() => this.#group.value.length === this.#allValues.length,
	);
	/** Whether some children, not all, are checked. */
	readonly indeterminate: boolean = $derived.by(
		() => this.#group.value.length !== this.#allValues.length && this.#group.value.length > 0,
	);
	/** The children the parent controls, by their rendered ids. */
	readonly ariaControls: string | undefined = $derived.by(() => {
		void this.#childIdsVersion;
		const ids: string[] = [];
		for (const value of this.#allValues) {
			ids.push(...(this.#childIds.get(value) ?? EMPTY));
		}
		return ids.join(" ") || undefined;
	});

	/** Pure: reads no context. `deps.group` is a live view of the group that owns the store. */
	constructor(deps: CheckboxGroupParentStoreDeps<T>) {
		this.#group = deps.group;
		this.#userSelection = untrack(() => deps.group.value);
		this.#lastValue = this.#userSelection;
	}

	/** Whether the child checkbox `value` is checked. */
	isChildChecked(value: string): boolean {
		return this.#group.value.includes(value);
	}

	// 4. Intents
	/**
	 * A press on the parent checkbox: selects all, none, or the user's own selection. A value set
	 * from outside since the last press becomes the user's selection, and the cycle starts again.
	 */
	toggleParent = (details: CheckboxGroupChangeEventDetails<T>): void => {
		untrack(() => {
			if (!haveSameValues(this.#group.value, this.#lastValue)) {
				this.#userSelection = this.#group.value;
				this.#status = "mixed";
			}
			const disabledStates = this.#disabledStates;
			const next = parentPress(
				this.#allValues,
				this.#userSelection,
				this.#group.value,
				this.#status,
				(value) => Boolean(disabledStates.get(value)),
			);
			this.#group.setValue(next.value, details);
			if (!details.isCanceled) {
				this.#status = next.status;
				this.#lastValue = next.value;
			}
		});
	};

	/** A press on the child checkbox `value`. */
	toggleChild = (
		value: string,
		checked: boolean,
		details: CheckboxGroupChangeEventDetails<T>,
	): void => {
		untrack(() => {
			const next = this.#group.value.slice();
			if (checked) {
				next.push(value);
			} else {
				next.splice(next.indexOf(value), 1);
			}
			this.#group.setValue(next, details);
			if (!details.isCanceled) {
				this.#userSelection = next;
				this.#lastValue = next;
				this.#status = "mixed";
			}
		});
	};

	/** Records whether the child `value` is disabled. Returns the removal function. */
	setChildDisabled = (value: string, disabled: boolean): (() => void) => {
		const states = this.#disabledStates;
		states.set(value, disabled);
		return () => {
			states.delete(value);
		};
	};

	/** Reports the id of the element the child `value` renders. Returns the removal function. */
	registerChildId = (value: string, id: string): (() => void) => {
		const childIds = this.#childIds;
		childIds.set(value, (childIds.get(value) ?? EMPTY).concat(id));
		this.#childIdsVersion = untrack(() => this.#childIdsVersion) + 1;
		return () => {
			const next = (childIds.get(value) ?? EMPTY).filter((item) => item !== id);
			if (next.length === 0) {
				childIds.delete(value);
			} else {
				childIds.set(value, next);
			}
			this.#childIdsVersion = untrack(() => this.#childIdsVersion) + 1;
		};
	};
}
