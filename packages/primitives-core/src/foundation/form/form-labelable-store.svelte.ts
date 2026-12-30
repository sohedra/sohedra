import { type ClaimSlot, ClaimedValue } from "../kernel/index.js";
import type { LabelableView, LabelableStoreDeps, LabelPress } from "./form-types.js";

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
	/** What a press on the label does, by the controls that claimed it, in their order. */
	readonly #presses = new Map<object, LabelPress>();
	#controlId: string | null | undefined = $state();
	#messageIds: readonly string[] = $state.raw([]);

	// 3. State
	/** `false`: a real labelable. */
	readonly isNull = false;

	/** Where Field.Label claims its id: the label's `aria-labelledby` slot. */
	readonly labelClaim: ClaimSlot<string>;
	/** Where a Field.Description claims its id: the first takes the reserved one. */
	readonly descriptionClaim: ClaimSlot<string>;
	/** Where a Field.Error claims its id while it shows: the first takes the reserved one. */
	readonly errorClaim: ClaimSlot<string>;
	/** Where a control claims what a press on its label does. */
	readonly pressClaim: ClaimSlot<LabelPress> = {
		claim: (control, press) => {
			this.#presses.set(control, press);
			return () => {
				if (this.#presses.get(control) === press) {
					this.#presses.delete(control);
				}
			};
		},
	};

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
	/** The label was pressed: does what the first control in it claimed. */
	press = (event: unknown): void => {
		const [first] = this.#presses.values();
		first?.(event);
	};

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
		const previous = this.#controlId;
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

	/** A message's claim: the part that took `first`'s reserved id claims it, the others the list. */
	#messageClaim(first: ClaimedValue<string>): ClaimSlot<string> {
		return {
			claim: (_token, id) => this.addMessageId(id),
			reserve: () => first.reserve(),
		};
	}

	/** Adds a describing message's id. Returns the removal function. */
	addMessageId = (id: string): (() => void) => {
		this.#messageIds = [...this.#messageIds, id];
		return () => {
			this.#messageIds = this.#messageIds.filter((item) => item !== id);
		};
	};

	// 5. Lifetime
	/** Ends the reserved ids' assumptions after the first effects. Called once by its builder. */
	connect(): void {
		this.#label.connect();
		this.#description.connect();
		this.#error.connect();
	}
}
