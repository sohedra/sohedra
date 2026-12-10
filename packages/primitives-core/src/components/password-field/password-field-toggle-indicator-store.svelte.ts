import { IndicatorStore } from "../../foundation/indicator/index.js";
import type { Scheduler } from "../../foundation/kernel/index.js";
import type { TransitionStatus } from "../../foundation/presence/index.js";
import type { PasswordFieldToggleIndicatorState } from "./password-field-types.js";

/** The PasswordField.ToggleIndicator props the store reads. */
export interface PasswordFieldToggleIndicatorStoreProps {
	/**
	 * The visibility the indicator shows in: `on` while revealed, `off` while hidden. Without it,
	 * the indicator always shows.
	 */
	readonly match: "on" | "off" | undefined;
}

/** A password field, as its toggle indicator reads it. */
export interface PasswordFieldToggleIndicatorRootPort {
	/** Whether the password is revealed as plain text. */
	readonly revealed: boolean;
	/** Whether the input and the toggle ignore user interaction. */
	readonly disabled: boolean;
}

/** A toggle, as an indicator inside it reads it. */
export interface PasswordFieldToggleIndicatorTogglePort {
	/** Whether the toggle ignores user interaction. */
	readonly disabled: boolean;
}

/** What a toggle indicator is given once, when it is built. */
export interface PasswordFieldToggleIndicatorStoreDeps {
	/** The password field the indicator is in. */
	readonly root: PasswordFieldToggleIndicatorRootPort;
	/** The toggle the indicator is in, whose disabled state it shows, or `null` outside one. */
	readonly toggle: PasswordFieldToggleIndicatorTogglePort | null;
	/** The platform's scheduler, which times the exit. */
	readonly scheduler: Scheduler;
}

/** A toggle indicator: when it shows for its `match`, its exit, and its state. */
export class PasswordFieldToggleIndicatorStore {
	// 1. Inputs
	readonly #root: PasswordFieldToggleIndicatorRootPort;
	readonly #toggle: PasswordFieldToggleIndicatorTogglePort | null;

	// 2. Owned objects
	/** Whether the indicator shows, and its presence while it animates out. */
	readonly indicator: IndicatorStore;

	// 3. State. `$derived.by` because the inputs are assigned in the constructor.
	/** PasswordField.ToggleIndicator's state: disabled with its toggle, else with the Root. */
	readonly state: PasswordFieldToggleIndicatorState = $derived.by(() => ({
		revealed: this.#root.revealed,
		disabled: this.#toggle ? this.#toggle.disabled : this.#root.disabled,
		transitionStatus: this.transitionStatus,
	}));

	/** Pure: reads no context. */
	constructor(
		props: () => PasswordFieldToggleIndicatorStoreProps,
		deps: PasswordFieldToggleIndicatorStoreDeps,
	) {
		const root = deps.root;
		this.#root = root;
		this.#toggle = deps.toggle;
		this.indicator = new IndicatorStore(
			() => {
				const match = props().match;
				return { shown: match === undefined || (match === "on") === root.revealed };
			},
			{ scheduler: deps.scheduler, waitsForExit: true },
		);
	}

	/** Whether the indicator shows for its `match`. */
	get shown(): boolean {
		return this.indicator.shown;
	}

	/** Where the indicator's enter or exit transition is. */
	get transitionStatus(): TransitionStatus {
		return this.indicator.transitionStatus;
	}

	// 5. Lifetime
	/** The indicator's presence. Called once by PasswordField.ToggleIndicator. */
	connect(): void {
		this.indicator.connect();
	}
}
