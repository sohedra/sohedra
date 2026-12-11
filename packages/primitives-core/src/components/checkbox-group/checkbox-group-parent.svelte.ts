import { type PlatformTypes, RegisteredViews } from "../../foundation/kernel/index.js";
import { parentCycleRestarts, parentPress } from "./checkbox-group-rules.js";
import type {
	CheckboxGroupChangeEventDetails,
	CheckboxGroupParentView,
	CheckboxChildView,
	CheckboxGroupParentDeps,
	CheckboxGroupLastChange,
} from "./checkbox-group-types.js";

const EMPTY: readonly string[] = [];

/**
 * A parent checkbox's coordination with its children: whether it shows checked or mixed, which
 * values a press on it selects (cycling through all, none and the mixed selection it remembers),
 * the ids it controls, and the children's disabled states.
 */
export class CheckboxGroupParent<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #group: CheckboxGroupParentView<T>;

	// 2. Owned objects
	// The child checkboxes, which register their views.
	readonly #children = new RegisteredViews<CheckboxChildView>();
	// Nothing renders it: the last change the group made, which the cycle advances from.
	#lastChange: CheckboxGroupLastChange | null = null;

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
	constructor(deps: CheckboxGroupParentDeps<T>) {
		this.#group = deps.group;
	}

	/** Whether the child checkbox `value` is checked. */
	isChildChecked(value: string): boolean {
		return this.#group.value.includes(value);
	}

	// 4. Intents
	/**
	 * A press on the parent checkbox: selects all, none, or the mixed selection, leaving disabled
	 * children as they are. A value set from outside, or `forcedIndeterminate` (the parent's own
	 * `indeterminate`) while the group isn't mixed, starts the cycle again from the value.
	 */
	toggleParent = (
		details: CheckboxGroupChangeEventDetails<T>,
		forcedIndeterminate: boolean,
	): void => {
		const value = this.#group.value;
		const lastChange = parentCycleRestarts(
			value,
			this.#lastChange,
			forcedIndeterminate && !this.indeterminate,
		)
			? null
			: this.#lastChange;
		const children = this.#children.all;
		const next = parentPress(this.#allValues, value, lastChange, (item) =>
			children.some((child) => child.value() === item && child.disabled()),
		);
		this.#change(next.value, next.mixed, details, value);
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
		this.#change(next, next, details, undefined);
	};

	/** Proposes `next` and, unless canceled, remembers the change and the value it landed as. */
	#change(
		next: string[],
		mixed: readonly string[],
		details: CheckboxGroupChangeEventDetails<T>,
		from: readonly string[] | undefined,
	): void {
		this.#group.setValue(next, details);
		if (details.isCanceled) {
			return;
		}
		this.#lastChange = {
			proposed: next,
			// A full selection isn't a mixed one to return to, even once `allValues` grows.
			mixed: mixed.length < this.#allValues.length ? mixed : EMPTY,
			from,
			stored: this.#group.value,
		};
	}

	/** A child checkbox registers its view; returns its release. */
	registerChild = (view: CheckboxChildView): (() => void) => this.#children.register(view);
}
