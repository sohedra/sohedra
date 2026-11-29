import type { FieldsetView } from "../../foundation/form/index.js";
import { ClaimedValue } from "../../foundation/kernel/index.js";
import type { FieldsetRootState } from "./fieldset-types.js";

/** The Fieldset.Root props the store reads. */
export interface FieldsetStoreProps {
	/** Whether the fieldset's controls ignore user interaction. */
	readonly disabled: boolean | undefined;
}

/** What a fieldset is given once, when it is built. */
export interface FieldsetStoreDeps {
	/** The enclosing fieldset: `NULL_FIELDSET` outside one. */
	readonly parent: FieldsetView;
	/** The id its legend takes, which the fieldset names from the server render on. */
	readonly legendId: string;
}

/**
 * A fieldset's state: disabled (its own or an ancestor's) and its legend's id. Fields, controls
 * and nested fieldsets read it as their `FieldsetView`.
 */
export class FieldsetStore implements FieldsetView {
	// 1. Inputs
	readonly #props: () => FieldsetStoreProps;
	readonly #parent: FieldsetView;

	// 2. Owned objects
	/**
	 * Where Fieldset.Legend claims its id. The legend renders after the fieldset's element, so the
	 * fieldset names it before the first effects run.
	 */
	readonly legendClaim: ClaimedValue<string>;

	// 3. Public state. `$derived.by` because `#props` is assigned in the constructor.
	/** `false`: a real fieldset. */
	readonly isNull = false;
	/** Whether the fieldset is disabled: its own prop or an enclosing fieldset's. */
	readonly disabled: boolean = $derived.by(
		() => this.#parent.disabled || (this.#props().disabled ?? false),
	);
	/** The state of Fieldset.Root and Fieldset.Legend. */
	readonly state: FieldsetRootState = $derived.by(() => ({ disabled: this.disabled }));

	/** Pure: reads no context. `props` is called inside the deriveds, so each prop stays reactive. */
	constructor(props: () => FieldsetStoreProps, deps: FieldsetStoreDeps) {
		this.#props = props;
		this.#parent = deps.parent;
		this.legendClaim = new ClaimedValue({ reserved: deps.legendId, expected: () => true });
	}

	/** The legend's id: while a Fieldset.Legend is in the document, and in the first render. */
	get legendId(): string | undefined {
		return this.legendClaim.current;
	}

	// 4. Intents
	/** Claims the legend's id for `token`. Returns the release function. */
	registerLegendId = (token: object, id: string): (() => void) => this.legendClaim.claim(token, id);

	// 5. Lifetime
	/** Ends the legend's assumption after the first effects. Called once by Fieldset.Root. */
	connect(): void {
		this.legendClaim.connect();
	}
}
