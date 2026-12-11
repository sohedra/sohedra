import { IndicatorStore } from "../../foundation/indicator/index.js";
import type { TransitionStatus } from "../../foundation/presence/index.js";
import type {
	PasswordFieldToggleIndicatorState,
	PasswordFieldToggleIndicatorStoreProps,
	PasswordFieldToggleIndicatorRootView,
	PasswordFieldToggleIndicatorToggleView,
	PasswordFieldToggleIndicatorStoreDeps,
} from "./password-field-types.js";

/** A toggle indicator: when it shows for its `match`, its exit, and its state. */
export class PasswordFieldToggleIndicatorStore {
	// 1. Inputs
	readonly #root: PasswordFieldToggleIndicatorRootView;
	readonly #toggle: PasswordFieldToggleIndicatorToggleView | null;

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
