// PasswordFieldToggleStore: its state, what disables it, and a press, which toggles the visibility
// unless the toggle is disabled.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import {
	PasswordFieldStore,
	PasswordFieldToggleStore,
} from "../../../src/components/password-field/index.js";
import { NULL_FIELD, NULL_FIELDSET, NULL_LABELABLE } from "../../../src/foundation/form/index.js";
import { bound } from "../../../src/foundation/kernel/index.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { element, event } from "../../kit/kit-stand-ins.js";

const CLICK = event("click");
const TOGGLE = element("toggle");

/** A Root and its Toggle, each disabled by its own prop when given. */
function setup(options: { rootDisabled?: boolean; toggleDisabled?: boolean } = {}) {
	const onRevealedChange = vi.fn();
	const rootProps = $state({
		id: undefined,
		defaultRevealed: undefined,
		onRevealedChange,
		disabled: options.rootDisabled,
	});
	let revealed = $state<boolean | undefined>(undefined);
	const passwordField = new PasswordFieldStore(() => rootProps, {
		revealed: bound(
			() => revealed,
			(next) => (revealed = next),
		),
		field: NULL_FIELD,
		fieldset: NULL_FIELDSET,
		labelable: NULL_LABELABLE,
		defaultId: "generated",
	});
	const toggleProps = $state({ disabled: options.toggleDisabled });
	const toggle = new PasswordFieldToggleStore(() => toggleProps, { root: passwordField });
	root(() => passwordField.connect());
	flushSync();
	return { passwordField, toggle, rootProps, toggleProps, onRevealedChange };
}

describe("PasswordFieldToggleStore", () => {
	it("toggles the visibility when pressed and shows it in its state", () => {
		const { passwordField, toggle, onRevealedChange } = setup();
		expect(toggle.state).toEqual({ revealed: false, disabled: false });

		toggle.press(CLICK, TOGGLE);

		expect(passwordField.revealed).toBe(true);
		expect(toggle.state.revealed).toBe(true);
		expect(onRevealedChange.mock.calls[0]![1].trigger).toBe(TOGGLE);
	});

	it.each([
		{ name: "its own prop", rootDisabled: false, toggleDisabled: true },
		{ name: "the Root", rootDisabled: true, toggleDisabled: false },
	])("is disabled by $name and ignores a press", ({ rootDisabled, toggleDisabled }) => {
		const { passwordField, toggle, onRevealedChange } = setup({ rootDisabled, toggleDisabled });
		expect(toggle.disabled).toBe(true);
		expect(toggle.state.disabled).toBe(true);

		toggle.press(CLICK, TOGGLE);

		expect(passwordField.revealed).toBe(false);
		expect(onRevealedChange).not.toHaveBeenCalled();
	});

	it("leaves the Root and the input enabled when only the toggle is disabled", () => {
		const { passwordField } = setup({ toggleDisabled: true });
		expect(passwordField.disabled).toBe(false);
	});
});
