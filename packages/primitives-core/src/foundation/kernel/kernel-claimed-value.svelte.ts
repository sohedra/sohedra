/** The value a slot names before its first effects run, so the server renders it too. */
export interface ClaimedValueReserve<T> {
	/** The value the part that takes it renders: its default id. */
	readonly reserved: T;
	/**
	 * Whether the slot names `reserved` while no part has taken it, as when its part renders after
	 * the element that names it. Read while rendering, on the server too.
	 * @default () => false
	 */
	readonly expected?: (() => boolean) | undefined;
}

/** The reserved value a part took, until it gives it back. */
export interface ClaimReservation<T> {
	/** The reserved value: the part's default id. */
	readonly value: T;
	/** Names `value` before the slot's first effects run, or nothing (`undefined`). */
	assume(value: T | undefined): void;
	/** Claims the slot, as {@link ClaimedValue.claim} does. */
	claim(token: object, value: T): () => void;
	/** Gives the reserved value back, for the next part. */
	release(): void;
}

/** What a part claims a value on: a {@link ClaimedValue}, or a list that one fronts. */
export interface ClaimSlot<T> {
	/** Claims `value` for `token`. Returns the release function. */
	claim(token: object, value: T): () => void;
	/** Takes the slot's reserved value for one part, when it has one. */
	reserve?(): ClaimReservation<T> | undefined;
}

/**
 * A single-slot value that parts claim with a token: the newest claim wins, and a release only
 * clears the slot while its token still holds the claim, so a late teardown (an outgoing part
 * playing an `out:` transition) can't clear its replacement's value. A slot with a reserved value
 * names it before its first effects run (on the server, and in the client's first render, which
 * matches it), and from then on only what a part claims.
 */
export class ClaimedValue<T> implements ClaimSlot<T> {
	#holder: object | null = null;
	#current: T | undefined = $state.raw();
	readonly #reserve: ClaimedValueReserve<T> | undefined;
	// The part that took the reserved value, and what it assumes the slot names.
	#reservation: { readonly assumed: T | undefined } | null = $state.raw(null);
	#settled = $state(false);

	/** `reserve`: the value named before the first effects run; without it, only claims count. */
	constructor(reserve?: ClaimedValueReserve<T>) {
		this.#reserve = reserve;
	}

	/** The newest claim's value; before the first effects, the reserved value it assumes. */
	get current(): T | undefined {
		const claimed = this.#current;
		const reserve = this.#reserve;
		if (claimed !== undefined || reserve === undefined || this.#settled) {
			return claimed;
		}
		const reservation = this.#reservation;
		if (reservation !== null) {
			return reservation.assumed;
		}
		return reserve.expected?.() ? reserve.reserved : undefined;
	}

	/** Claims the slot for `token` with `value`. Returns the release function. */
	claim(token: object, value: T): () => void {
		this.#holder = token;
		this.#current = value;
		return () => {
			if (this.#holder === token) {
				this.#holder = null;
				this.#current = undefined;
			}
		};
	}

	/**
	 * Takes the reserved value for a part, which renders it as its default: `undefined` when the
	 * slot has none or another part holds it. Called while the part initialises.
	 */
	reserve(): ClaimReservation<T> | undefined {
		const reserve = this.#reserve;
		if (reserve === undefined || this.#reservation !== null) {
			return undefined;
		}
		this.#reservation = { assumed: reserve.reserved };
		return {
			value: reserve.reserved,
			assume: (assumed) => {
				this.#reservation = { assumed };
			},
			claim: (token, value) => this.claim(token, value),
			release: () => {
				this.#reservation = null;
			},
		};
	}

	/** Ends the assumptions once the platform's first effects run. Call once, from `connect()`. */
	connect(): void {
		// The first effects run after the first render: from here on, only a claim names a value.
		$effect(() => {
			this.#settled = true;
		});
	}
}
