// PasswordFieldInputStore: the type and autofill hint it renders as the visibility changes, the
// password type it mounts with, its state, and the text control it owns (disabled, id).
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import type { FieldControlValue } from "../../../src/components/field/index.js";
import {
	PasswordFieldInputStore,
	type PasswordFieldInputStoreProps,
	PasswordFieldStore,
	type PasswordFieldStoreProps,
} from "../../../src/components/password-field/index.js";
import {
	type FieldRootView,
	type LabelableView,
	NULL_FIELD,
	NULL_FIELDSET,
	NULL_LABELABLE,
} from "../../../src/foundation/form/index.js";
import { bound, type PlatformTypes } from "../../../src/foundation/kernel/index.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { fieldStandIn } from "../../kit/kit-form.svelte.js";
import { element, event } from "../../kit/kit-stand-ins.js";

type RootProps = {
	-readonly [
		K in keyof PasswordFieldStoreProps<PlatformTypes>
	]: PasswordFieldStoreProps<PlatformTypes>[K];
};
type InputProps = {
	-readonly [
		K in keyof PasswordFieldInputStoreProps<PlatformTypes>
	]: PasswordFieldInputStoreProps<PlatformTypes>[K];
};

const CLICK = event("click");
const TOGGLE = element("toggle");

/** A Root and its Input as PasswordField.Root and PasswordField.Input build them. */
function setup(
	rootInitial: Partial<RootProps> = {},
	inputInitial: Partial<InputProps> = {},
	deps: { field?: FieldRootView; labelable?: LabelableView } = {},
) {
	const rootProps = $state<RootProps>({
		id: undefined,
		defaultRevealed: undefined,
		onRevealedChange: undefined,
		disabled: undefined,
		...rootInitial,
	});
	let revealed = $state<boolean | undefined>(undefined);
	const passwordField = new PasswordFieldStore(() => rootProps, {
		revealed: bound(
			() => revealed,
			(next) => (revealed = next),
		),
		field: deps.field ?? NULL_FIELD,
		fieldset: NULL_FIELDSET,
		labelable: deps.labelable ?? NULL_LABELABLE,
		defaultId: "generated",
	});
	const inputProps = $state<InputProps>({
		id: undefined,
		name: undefined,
		defaultValue: undefined,
		onValueChange: undefined,
		autoComplete: undefined,
		...inputInitial,
	});
	let value = $state<FieldControlValue | undefined>(undefined);
	const input = new PasswordFieldInputStore(() => inputProps, {
		root: passwordField,
		value: bound(
			() => value,
			(next) => (value = next),
		),
		field: deps.field ?? NULL_FIELD,
		fieldset: NULL_FIELDSET,
		labelable: deps.labelable ?? NULL_LABELABLE,
	});
	root(() => {
		passwordField.connect();
		input.connect();
	});
	flushSync();
	return { passwordField, input, rootProps, inputProps };
}

describe("PasswordFieldInputStore", () => {
	describe("type", () => {
		it("is a password while hidden and text while revealed", () => {
			const { passwordField, input } = setup();
			input.attached();
			expect(input.type).toBe("password");

			passwordField.toggle(CLICK, TOGGLE);
			expect(input.type).toBe("text");

			passwordField.toggle(CLICK, TOGGLE);
			expect(input.type).toBe("password");
		});

		it("mounts as a password while revealed and shows text once its input is attached", () => {
			const { input } = setup({ defaultRevealed: true });
			expect(input.type).toBe("password");

			input.attached();
			expect(input.type).toBe("text");
		});
	});

	describe("autoComplete", () => {
		it("hints a current password by default", () => {
			const { input } = setup();
			input.attached();
			expect(input.autoComplete).toBe("current-password");
		});

		it("turns the hint off while revealed and restores it when hidden again", () => {
			const { passwordField, input } = setup({}, { autoComplete: "new-password" });
			input.attached();
			const hints = [input.autoComplete];

			passwordField.toggle(CLICK, TOGGLE);
			hints.push(input.autoComplete);
			passwordField.toggle(CLICK, TOGGLE);
			hints.push(input.autoComplete);

			expect(hints).toEqual(["new-password", "off", "new-password"]);
		});

		it("keeps the hint while a revealed field mounts as a password", () => {
			const { input } = setup({ defaultRevealed: true });
			expect(input.autoComplete).toBe("current-password");

			input.attached();
			expect(input.autoComplete).toBe("off");
		});
	});

	describe("state", () => {
		it("is the text control's state with the visibility", () => {
			const standIn = fieldStandIn({ touched: true });
			const { passwordField, input } = setup({}, {}, { field: standIn.field });
			expect(input.state).toEqual({ ...input.control.state, revealed: false });
			expect(input.state.touched).toBe(true);

			passwordField.toggle(CLICK, TOGGLE);
			expect(input.state.revealed).toBe(true);
		});

		it("is disabled when the Root is", () => {
			const { input, rootProps } = setup({ disabled: true });
			expect(input.control.disabled).toBe(true);
			expect(input.state.disabled).toBe(true);

			rootProps.disabled = false;
			expect(input.state.disabled).toBe(false);
		});
	});

	describe("id", () => {
		it("takes the Root's generated id outside a Field", () => {
			expect(setup().input.control.controlId.value).toBe("generated");
		});

		it("takes the Root's id prop", () => {
			expect(setup({ id: "root-id" }).input.control.controlId.value).toBe("root-id");
		});

		it("prefers its own id over the Root's", () => {
			const { input, passwordField } = setup({ id: "root-id" }, { id: "input-id" });
			expect(input.control.controlId.value).toBe("input-id");
			expect(passwordField.fallbackInputId).toBe("root-id");
		});

		it("takes the Field's control id in a Field until it registers its own", () => {
			const labelable = { ...NULL_LABELABLE, isNull: false, controlId: "field-control" };
			const { input, passwordField } = setup({}, {}, { labelable });
			expect(input.control.controlId.value).toBe("field-control");
			expect(passwordField.fallbackInputId).toBe(undefined);
		});
	});
});
