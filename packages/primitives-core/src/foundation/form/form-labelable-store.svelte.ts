import { untrack } from "svelte";

import { type ClaimSlot, ClaimedValue } from "../kernel/index.js";
import type { LabelableView } from "./form-types.js";

/** What a labelable is given once, when it is built. */
export interface LabelableStoreDeps {
	/** The id a control gets until one registers its own. */
	readonly defaultId: string;
	/** The enclosing labelable: `NULL_LABELABLE` outside one. */
	readonly parent: LabelableView;
	/**
	 * The ids its label, its first description and its first error take, which the labelable names
	 * from the server render on. Without them, only what the parts claim once mounted.
	 */
	readonly reserved?: {
		readonly label: string;
		readonly description: string;
		readonly error: string;
	};
	/** Whether it names a description and an error before their parts render (they follow the control). */
	readonly expects?: { readonly description: () => boolean; readonly error: () => boolean };
}

/**
 * A labelable (Field.Root, Field.Item): the control its label points at, the label's id, and the
 * ids of the messages that describe the control.
 */
export class LabelableStore implements LabelableView {
	// 1. Inputs
	readonly #defaultId: string;
	readonly #parent: LabelableView;

	// 2. Owned objects
	readonly #registrations = new Map<symbol, string | null>();
	/** The label's id, claimed by the label while it is in the document. */
	readonly #label: ClaimedValue<string>;
	/** The first description's and the first error's ids; the others are in `#messageIds`. */
	readonly #description: ClaimedValue<string>;
	readonly #error: ClaimedValue<string>;
	#controlId: string | null | undefined = $state();
	#messageIds: readonly string[] = $state.raw([]);

	// 3. Public state
	/** `false`: a real labelable. */
	readonly isNull = false;

	/** Where Field.Label claims its id: the label's `aria-labelledby` slot. */
	readonly labelClaim: ClaimSlot<string>;
	/** Where a Field.Description claims its id: the first takes the reserved one. */
	readonly descriptionClaim: ClaimSlot<string>;
	/** Where a Field.Error claims its id while it shows: the first takes the reserved one. */
	readonly errorClaim: ClaimSlot<string>;

	/** Pure: reads no context. */
	constructor(deps: LabelableStoreDeps) {
		this.#defaultId = deps.defaultId;
		this.#parent = deps.parent;
		this.#controlId = deps.defaultId;
		const { reserved, expects } = deps;
		this.#label = new ClaimedValue(reserved && { reserved: reserved.label });
		this.#description = new ClaimedValue(
			reserved && { reserved: reserved.description, expected: expects?.description },
		);
		this.#error = new ClaimedValue(
			reserved && { reserved: reserved.error, expected: expects?.error },
		);
		this.labelClaim = this.#label;
		this.descriptionClaim = this.#messageClaim(this.#description);
		this.errorClaim = this.#messageClaim(this.#error);
	}

	/** The id of the control the label points at; `null` makes the label omit `for`. */
	get controlId(): string | null | undefined {
		return this.#controlId;
	}

	/** The label's id, while a label is in the document. */
	get labelId(): string | undefined {
		return this.#label.current;
	}

	/** The ids of the messages that describe the control: the first description and error first. */
	get messageIds(): readonly string[] {
		const first = [this.#description.current, this.#error.current].filter(
			(id): id is string => id !== undefined,
		);
		return first.length === 0 ? this.#messageIds : [...first, ...this.#messageIds];
	}

	/** `aria-describedby` for the control: `external` ids, then the parent's and this labelable's. */
	describedBy(external: string | undefined | null): string | undefined {
		const ids = external ? external.split(" ") : [];
		ids.push(...this.#parent.messageIds, ...this.messageIds);
		return Array.from(new Set(ids)).join(" ") || undefined;
	}

	// 4. Intents
	/**
	 * A control registers its id under `source` (`undefined` withdraws it). The label keeps pointing
	 * at the current control while it is still registered, so a quick remount doesn't move it.
	 */
	registerControlId = (source: symbol, nextId: string | null | undefined): void => {
		const registrations = this.#registrations;
		if (nextId === undefined) {
			registrations.delete(source);
		} else {
			registrations.set(source, nextId);
		}
		if (registrations.size === 0) {
			// Nothing claims the label any more: it keeps pointing where it did.
			return;
		}
		const previous = untrack(() => this.#controlId);
		let next: string | null | undefined;
		for (const id of registrations.values()) {
			if (id === previous) {
				return;
			}
			if (next === undefined) {
				next = id;
			}
		}
		this.#controlId = next;
	};

	/** Points the label back at the default id while no control registers one. */
	resetControlId = (): void => {
		if (this.#registrations.size === 0) {
			this.#controlId = this.#defaultId;
		}
	};

	/** Claims the label id for `token`. Returns the release function. */
	registerLabelId = (token: object, id: string): (() => void) => this.#label.claim(token, id);

	/** A message's claim: the part that took `first`'s reserved id claims it, the others the list. */
	#messageClaim(first: ClaimedValue<string>): ClaimSlot<string> {
		return {
			claim: (_token, id) => this.addMessageId(id),
			reserve: () => first.reserve(),
		};
	}

	/** Adds a describing message's id. Returns the removal function. */
	addMessageId = (id: string): (() => void) => {
		this.#messageIds = [...untrack(() => this.#messageIds), id];
		return () => {
			this.#messageIds = untrack(() => this.#messageIds).filter((item) => item !== id);
		};
	};

	// 5. Lifetime
	/** Ends the reserved ids' assumptions after the first effects. Called once by the part that builds it. */
	connect(): void {
		this.#label.connect();
		this.#description.connect();
		this.#error.connect();
	}
}
