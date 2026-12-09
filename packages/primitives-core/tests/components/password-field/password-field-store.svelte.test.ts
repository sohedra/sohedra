// PasswordFieldStore: the visibility through the binding and its default, the toggle's, a form
// submit's and a form reset's change requests, what disables the field, and the input's id.
import { flushSync } from "svelte";
import { describe, expect, it, type Mock, vi } from "vitest";

import {
	type PasswordFieldRootChangeEventDetails,
	PasswordFieldStore,
	type PasswordFieldStoreProps,
} from "../../../src/components/password-field/index.js";
import {
	type FieldRootView,
	type FieldsetView,
	type LabelableView,
	NULL_FIELD,
	NULL_FIELDSET,
	NULL_LABELABLE,
} from "../../../src/foundation/form/index.js";
import { bound, type PlatformTypes, REASONS } from "../../../src/foundation/kernel/index.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { fieldStandIn } from "../../kit/kit-form.svelte.js";
import { element, event } from "../../kit/kit-stand-ins.js";

/** PasswordField.Root's props as `$state`, the way the component exposes them, with the binding. */
type Props = PasswordFieldStoreProps<PlatformTypes> & { revealed: boolean | undefined };
type MutableProps = { -readonly [K in keyof Props]: Props[K] };

const DEFAULTS: MutableProps = {
	revealed: undefined,
	defaultRevealed: undefined,
	onRevealedChange: undefined,
	disabled: undefined,
	id: undefined,
};

/** What onRevealedChange receives. */
type OnRevealedChange = (
	revealed: boolean,
	details: PasswordFieldRootChangeEventDetails<PlatformTypes>,
) => void;

const CLICK = event("click");
const SUBMIT = event("submit");
const RESET = event("reset");
const TOGGLE = element("toggle");

/**
 * The store as PasswordField.Root builds it. `decline` gives it a binding that keeps every write
 * out, as an app that holds the visibility and refuses the change does, or only the writes it
 * returns `true` for.
 */
function setup(
	initial: Partial<MutableProps> = {},
	deps: {
		field?: FieldRootView;
		fieldset?: FieldsetView;
		labelable?: LabelableView;
		decline?: boolean | (() => boolean);
		/** `false` leaves the store before its first effects: not connected. */
		connected?: boolean;
	} = {},
) {
	const onRevealedChange = vi.fn<OnRevealedChange>();
	const props = $state<MutableProps>({ ...DEFAULTS, onRevealedChange, ...initial });
	const store = new PasswordFieldStore(() => props, {
		revealed: bound(
			() => props.revealed,
			(next) => {
				const decline = typeof deps.decline === "function" ? deps.decline() : deps.decline;
				if (!decline) {
					props.revealed = next;
				}
			},
		),
		field: deps.field ?? NULL_FIELD,
		fieldset: deps.fieldset ?? NULL_FIELDSET,
		labelable: deps.labelable ?? NULL_LABELABLE,
		defaultId: "generated",
	});
	if (deps.connected !== false) {
		root(() => store.connect());
		flushSync();
	}
	return { store, props, onRevealedChange };
}

/** Each reported change as `"<revealed> <reason>"`. */
function reported(onRevealedChange: Mock<OnRevealedChange>): string[] {
	return onRevealedChange.mock.calls.map(([revealed, details]) => `${revealed} ${details.reason}`);
}

describe("PasswordFieldStore", () => {
	describe("visibility", () => {
		it("is hidden by default", () => {
			const { store } = setup();
			expect(store.revealed).toBe(false);
			expect(store.state.revealed).toBe(false);
		});

		it("starts revealed with defaultRevealed", () => {
			const { store } = setup({ defaultRevealed: true });
			expect(store.revealed).toBe(true);
		});

		it("follows a bound value set from outside", () => {
			const { store, props } = setup({ revealed: false });
			props.revealed = true;
			expect(store.revealed).toBe(true);
		});
	});

	describe("toggle", () => {
		it("flips the visibility and reports the press with its event and trigger", () => {
			const { store, onRevealedChange } = setup();
			store.toggle(CLICK, TOGGLE);

			expect(store.revealed).toBe(true);
			expect(onRevealedChange).toHaveBeenCalledTimes(1);
			const [revealed, details] = onRevealedChange.mock.calls[0]!;
			expect(revealed).toBe(true);
			expect(details.reason).toBe(REASONS.none);
			expect(details.event).toBe(CLICK);
			expect(details.trigger).toBe(TOGGLE);

			store.toggle(CLICK, TOGGLE);
			expect(store.revealed).toBe(false);
		});

		it("keeps the visibility when onRevealedChange cancels", () => {
			const onRevealedChange = vi.fn<OnRevealedChange>((_revealed, details) => details.cancel());
			const { store } = setup({ onRevealedChange });
			store.toggle(CLICK, TOGGLE);
			expect(onRevealedChange).toHaveBeenCalledTimes(1);
			expect(store.revealed).toBe(false);
		});

		it("only reports the request when the app holds the visibility and refuses it", () => {
			const { store, onRevealedChange } = setup({ revealed: false }, { decline: true });
			store.toggle(CLICK, TOGGLE);

			expect(reported(onRevealedChange)).toEqual([`true ${REASONS.none}`]);
			expect(store.revealed).toBe(false);
		});
	});

	describe("form submit", () => {
		it("hides a revealed password and reports why", () => {
			const { store, onRevealedChange } = setup({ defaultRevealed: true });
			store.formSubmit(SUBMIT);

			expect(store.revealed).toBe(false);
			expect(reported(onRevealedChange)).toEqual([`false ${REASONS.formSubmit}`]);
			expect(onRevealedChange.mock.calls[0]![1].event).toBe(SUBMIT);
		});

		it("keeps the password revealed when the form-submit change is canceled", () => {
			const { store } = setup({
				defaultRevealed: true,
				onRevealedChange: (_revealed, details) => {
					if (details.reason === REASONS.formSubmit) {
						details.cancel();
					}
				},
			});
			store.formSubmit(SUBMIT);
			expect(store.revealed).toBe(true);
		});

		it("reports nothing for a hidden password the field holds itself", () => {
			const { store, onRevealedChange } = setup();
			store.formSubmit(SUBMIT);
			expect(onRevealedChange).not.toHaveBeenCalled();
		});

		it("reports a submit while the app hasn't applied a reveal it was asked for", () => {
			const { store, onRevealedChange } = setup({ revealed: false }, { decline: true });
			store.toggle(CLICK, TOGGLE);
			store.formSubmit(SUBMIT);

			expect(reported(onRevealedChange)).toEqual([
				`true ${REASONS.none}`,
				`false ${REASONS.formSubmit}`,
			]);
		});
	});

	describe("form reset", () => {
		it.each([
			{ name: "hidden", defaultRevealed: false },
			{ name: "revealed", defaultRevealed: true },
		])("restores the initial visibility when it started $name", ({ defaultRevealed }) => {
			const { store, onRevealedChange } = setup({ defaultRevealed });
			store.toggle(CLICK, TOGGLE);
			expect(store.revealed).toBe(!defaultRevealed);

			store.formReset(RESET);

			expect(store.revealed).toBe(defaultRevealed);
			expect(reported(onRevealedChange)).toEqual([
				`${!defaultRevealed} ${REASONS.none}`,
				`${defaultRevealed} ${REASONS.formReset}`,
			]);
		});

		it("keeps the visibility when the form-reset change is canceled", () => {
			const { store } = setup({
				onRevealedChange: (_revealed, details) => {
					if (details.reason === REASONS.formReset) {
						details.cancel();
					}
				},
			});
			store.toggle(CLICK, TOGGLE);
			store.formReset(RESET);
			expect(store.revealed).toBe(true);
		});

		it("restores the visibility the field started with, not a later default", () => {
			const { store, props } = setup({ defaultRevealed: false });
			props.defaultRevealed = true;
			store.toggle(CLICK, TOGGLE);
			store.formReset(RESET);
			expect(store.revealed).toBe(false);
		});

		it("reports nothing when the visibility the field holds itself wouldn't change", () => {
			const { store, onRevealedChange } = setup();
			store.formReset(RESET);
			expect(onRevealedChange).not.toHaveBeenCalled();
		});

		it("resets a visibility the app holds through the binding", () => {
			const { store, props } = setup({ revealed: false });
			store.toggle(CLICK, TOGGLE);
			expect(props.revealed).toBe(true);

			store.formReset(RESET);
			expect(props.revealed).toBe(false);
		});
	});

	describe("a submit and a reset the app holds", () => {
		it("reports both even when the visibility already matches", () => {
			const { store, onRevealedChange } = setup({ revealed: false }, { decline: true });
			store.formSubmit(SUBMIT);
			store.formReset(RESET);

			expect(reported(onRevealedChange)).toEqual([
				`false ${REASONS.formSubmit}`,
				`false ${REASONS.formReset}`,
			]);
		});

		it("reports a submit after a reset the app ignored in the same handler", () => {
			const changes: string[] = [];
			let ignoring = false;
			const { store } = setup(
				{
					revealed: false,
					onRevealedChange: (next, details) => {
						changes.push(`${next} ${details.reason}`);
						ignoring = details.reason === REASONS.formReset;
					},
				},
				{ decline: () => ignoring },
			);
			store.toggle(CLICK, TOGGLE);
			store.formReset(RESET);
			expect(store.revealed).toBe(true);
			store.formSubmit(SUBMIT);

			expect(changes).toEqual([
				`true ${REASONS.none}`,
				`false ${REASONS.formReset}`,
				`false ${REASONS.formSubmit}`,
			]);
			expect(store.revealed).toBe(false);
		});
	});

	describe("changes in one handler", () => {
		it.each([
			{ name: "hides the password", cancelSubmit: false, revealed: false },
			{
				name: "keeps the restored visibility when the submit is canceled",
				cancelSubmit: true,
				revealed: true,
			},
		])("applies a reset and then a submit in order, and $name", ({ cancelSubmit, revealed }) => {
			const changes: string[] = [];
			const { store } = setup({
				defaultRevealed: true,
				onRevealedChange: (next, details) => {
					changes.push(`${next} ${details.reason}`);
					if (cancelSubmit && details.reason === REASONS.formSubmit) {
						details.cancel();
					}
				},
			});
			store.toggle(CLICK, TOGGLE);
			store.formReset(RESET);
			store.formSubmit(SUBMIT);

			expect(changes).toEqual([
				`false ${REASONS.none}`,
				`true ${REASONS.formReset}`,
				`false ${REASONS.formSubmit}`,
			]);
			expect(store.revealed).toBe(revealed);
		});

		it("applies a submit after a toggle", () => {
			const { store, onRevealedChange } = setup();
			store.toggle(CLICK, TOGGLE);
			store.formSubmit(SUBMIT);

			expect(reported(onRevealedChange)).toEqual([
				`true ${REASONS.none}`,
				`false ${REASONS.formSubmit}`,
			]);
			expect(store.revealed).toBe(false);
		});
	});

	describe("disabled", () => {
		it.each([
			{ name: "its own prop", props: { disabled: true }, deps: {} },
			{ name: "its Field", props: {}, deps: { field: fieldStandIn({ disabled: true }).field } },
			{ name: "its Fieldset", props: {}, deps: { fieldset: { isNull: false, disabled: true } } },
		])("is disabled by $name", ({ props, deps }) => {
			const { store } = setup(props, deps);
			expect(store.disabled).toBe(true);
			expect(store.state.disabled).toBe(true);
		});

		it("is enabled by default", () => {
			expect(setup().store.disabled).toBe(false);
		});
	});

	describe("state", () => {
		it("carries the field's state with the visibility and disabled", () => {
			const standIn = fieldStandIn({ touched: true });
			const { store } = setup({ defaultRevealed: true }, { field: standIn.field });
			expect(store.state).toEqual({ ...standIn.field.state, disabled: false, revealed: true });

			standIn.state.disabled = true;
			expect(store.state.disabled).toBe(true);
		});
	});

	describe("input id", () => {
		it("falls back to a generated one outside a Field", () => {
			expect(setup().store.fallbackInputId).toBe("generated");
		});

		it("falls back to the id prop, in a Field too", () => {
			const { store, props } = setup({ id: "password" });
			expect(store.fallbackInputId).toBe("password");
			props.id = "new-password";
			expect(store.fallbackInputId).toBe("new-password");

			const labelable = { ...NULL_LABELABLE, isNull: false, controlId: undefined };
			expect(setup({ id: "password" }, { labelable }).store.fallbackInputId).toBe("password");
		});

		it("has no fallback in a Field without its own id", () => {
			const labelable = { ...NULL_LABELABLE, isNull: false, controlId: "field-control" };
			expect(setup({}, { labelable }).store.fallbackInputId).toBe(undefined);
		});

		it.each([
			{ name: "a generated one outside a Field", props: {}, controlId: null, id: "generated" },
			{ name: "the id prop", props: { id: "password" }, controlId: null, id: "password" },
			{
				name: "the Field's control id",
				props: {},
				controlId: "field-control",
				id: "field-control",
			},
		])("names $name before its first effects run", ({ props, controlId, id }) => {
			const labelable =
				controlId === null ? NULL_LABELABLE : { ...NULL_LABELABLE, isNull: false, controlId };
			const { store } = setup(props, { labelable, connected: false });
			expect(store.inputId).toBe(id);
		});

		it("names only the id the input renders with once its first effects ran", () => {
			const { store } = setup({ id: "password" });
			expect(store.inputId).toBe(undefined);

			const release = store.renderedInputId.claim({}, "actual");
			expect(store.inputId).toBe("actual");

			release();
			expect(store.inputId).toBe(undefined);
		});
	});
});
