import { ClaimedValue } from "../../foundation/kernel/index.js";

/** The Combobox.Group props the store reads. */
export interface ComboboxGroupStoreProps {
	/** The items a `Collection` inside the group renders. */
	readonly items: readonly unknown[] | undefined;
}

/** What a group is given once, when it is built. */
export interface ComboboxGroupStoreDeps {
	/** The id of the label the group assumes before its Combobox.GroupLabel claims one. */
	readonly labelId: string;
}

/** Combobox.Group: the label it is labelled by, and the items its `Collection` renders. */
export class ComboboxGroupStore {
	// 1. Inputs
	readonly #props: () => ComboboxGroupStoreProps;

	// 2. Owned objects
	/** The id of the label the group is labelled by, claimed by Combobox.GroupLabel inside it. */
	readonly labelClaim: ClaimedValue<string>;

	// 3. State. `$derived.by` because the inputs are assigned in the constructor.
	/** The items a `Collection` inside the group renders. */
	readonly items: readonly unknown[] | undefined = $derived.by(() => this.#props().items);

	/** Pure: builds the label slot, which assumes its label is rendered. */
	constructor(props: () => ComboboxGroupStoreProps, deps: ComboboxGroupStoreDeps) {
		this.#props = props;
		this.labelClaim = new ClaimedValue({ reserved: deps.labelId, expected: () => true });
	}

	// 5. Lifetime
	/** Follows the label's claims. */
	connect(): void {
		this.labelClaim.connect();
	}
}
