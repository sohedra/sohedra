import { ClaimedValue } from "../../foundation/kernel/index.js";

/** The filter of a filterable menu, as a group reads it. */
export interface MenuGroupFilterPort {
	/** Whether the query left no items in `group`. */
	isGroupHidden(group: object): boolean;
}

/** What a group is given once, when it is built. */
export interface MenuGroupStoreDeps {
	/** The id of the label the group assumes before its Menu.GroupLabel claims one. */
	readonly labelId: string;
	/** The menu's filter; `null` in a plain menu. */
	readonly filter: MenuGroupFilterPort | null;
}

/**
 * Menu.Group, and the group a Menu.RadioGroup is: the label it is labelled by, and, in a filterable
 * menu, whether the query left it no items. Its items join the filter with the group's identity.
 */
export class MenuGroupStore {
	// 1. Inputs
	readonly #filter: MenuGroupFilterPort | null;

	// 2. Owned objects
	/** The id of the label the group is labelled by, claimed by Menu.GroupLabel inside it. */
	readonly labelClaim: ClaimedValue<string>;

	// 3. State. `$derived.by` because the inputs are assigned in the constructor.
	/** Whether the group hides: the query left it no items, its label included. */
	readonly filterHidden: boolean = $derived.by(() => this.#filter?.isGroupHidden(this) ?? false);

	/** Pure: builds the label slot, which assumes its label is rendered. */
	constructor(deps: MenuGroupStoreDeps) {
		this.#filter = deps.filter;
		this.labelClaim = new ClaimedValue({ reserved: deps.labelId, expected: () => true });
	}

	// 5. Lifetime
	/** Follows the label's claims. */
	connect(): void {
		this.labelClaim.connect();
	}
}
