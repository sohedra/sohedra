import { type PlatformTypes, RegisteredViews } from "../../foundation/kernel/index.js";
import { changedSinceProposal, type ParentStatus, parentPress } from "./checkbox-group-rules.js";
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

/** What a parent checkbox reads of a child checkbox, live. */
export interface CheckboxChildView {
	/** The child's value: what identifies it in the group. */
	value(): string | undefined;
	/** Whether the child is disabled: a press on the parent leaves it as it is. */
	disabled(): boolean;
	/** The id the child's element renders with, which the parent controls; none for the parent. */
	renderedId(): string | undefined;
}

/** What a parent checkbox's coordination is given once. */
export interface CheckboxGroupParentStoreDeps<T extends PlatformTypes> {
	/** The group that owns the parent checkbox. */
	readonly group: CheckboxGroupParentView<T>;
}

const EMPTY: readonly string[] = [];

/**
 * A parent checkbox's coordination with its children: whether it shows checked or mixed, which
 * values a press on it selects (cycling through all, none and the user's own selection), the ids
 * it controls, and the children's disabled states.
 */
export class CheckboxGroupParentStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #group: CheckboxGroupParentView<T>;

	// 2. Owned objects
	// The child checkboxes, which register their views.
	readonly #children = new RegisteredViews<CheckboxChildView>();
	// Bookkeeping nothing renders: the selection the user made through the children, restored by
	// the mixed step of the cycle, and the value the cycle last proposed.
	#userSelection: readonly string[];
	#lastValue: readonly string[];
	#status: ParentStatus = $state("mixed");

	// 3. State. `$derived.by` because `#group` is assigned in the constructor.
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
		const ids: string[] = [];
		for (const value of this.#allValues) {
			for (const child of this.#children.all) {
				const id = child.renderedId();
				if (id && child.value() === value) {
					ids.push(id);
				}
			}
		}
		return ids.join(" ") || undefined;
	});

	/** Pure: reads no context. `deps.group` is a live view of the group that owns the store. */
	constructor(deps: CheckboxGroupParentStoreDeps<T>) {
		this.#group = deps.group;
		this.#userSelection = deps.group.value;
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
		if (changedSinceProposal(this.#group.value, this.#lastValue)) {
			this.#userSelection = this.#group.value;
			this.#status = "mixed";
		}
		const children = this.#children.all;
		const next = parentPress(
			this.#allValues,
			this.#userSelection,
			this.#group.value,
			this.#status,
			(value) => children.some((child) => child.value() === value && child.disabled()),
		);
		this.#group.setValue(next.value, details);
		if (!details.isCanceled) {
			this.#status = next.status;
			this.#lastValue = next.value;
		}
	};

	/** A press on the child checkbox `value`. */
	toggleChild = (
		value: string,
		checked: boolean,
		details: CheckboxGroupChangeEventDetails<T>,
	): void => {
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
	};

	/** A child checkbox registers its view; returns its release. */
	registerChild = (view: CheckboxChildView): (() => void) => this.#children.register(view);
}
