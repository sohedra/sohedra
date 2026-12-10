// PasswordFieldToggleIndicatorStore: when it shows for each `match`, which disabled state it
// follows inside a toggle and outside one, and its state.
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import {
	PasswordFieldStore,
	PasswordFieldToggleIndicatorStore,
	PasswordFieldToggleStore,
} from "../../../src/components/password-field/index.js";
import { NULL_FIELD, NULL_FIELDSET, NULL_LABELABLE } from "../../../src/foundation/form/index.js";
import { bound } from "../../../src/foundation/kernel/index.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform } from "../../kit/kit-fake-platform.js";
import { element, event } from "../../kit/kit-stand-ins.js";

const CLICK = event("click");
const TOGGLE = element("toggle");

/**
 * A Root and an indicator with `match`, inside a Toggle when `inToggle`; each part is disabled by
 * its own prop when given.
 */
function setup(
	options: {
		match?: "on" | "off";
		inToggle?: boolean;
		rootDisabled?: boolean;
		toggleDisabled?: boolean;
	} = {},
) {
	const { scheduler } = createFakePlatform();
	const rootProps = $state({
		id: undefined,
		defaultRevealed: undefined,
		onRevealedChange: undefined,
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
	const toggle = options.inToggle
		? new PasswordFieldToggleStore(() => ({ disabled: options.toggleDisabled }), {
				root: passwordField,
			})
		: null;
	const indicator = new PasswordFieldToggleIndicatorStore(() => ({ match: options.match }), {
		root: passwordField,
		toggle,
		scheduler,
	});
	root(() => {
		passwordField.connect();
		indicator.connect();
	});
	flushSync();
	return { passwordField, indicator };
}

describe("PasswordFieldToggleIndicatorStore", () => {
	describe("match", () => {
		it.each([
			{ match: undefined, hidden: true, revealed: true },
			{ match: "on" as const, hidden: false, revealed: true },
			{ match: "off" as const, hidden: true, revealed: false },
		])("with match $match it shows while hidden: $hidden, while revealed: $revealed", (row) => {
			const { passwordField, indicator } = setup({ match: row.match });
			expect(indicator.shown).toBe(row.hidden);

			passwordField.toggle(CLICK, TOGGLE);
			flushSync();
			expect(indicator.shown).toBe(row.revealed);
		});
	});

	describe("disabled", () => {
		it.each([
			{ name: "its toggle is disabled", rootDisabled: false, toggleDisabled: true, disabled: true },
			{ name: "the Root is disabled", rootDisabled: true, toggleDisabled: false, disabled: true },
			{ name: "neither is disabled", rootDisabled: false, toggleDisabled: false, disabled: false },
		])("inside a toggle, is disabled: $disabled when $name", (row) => {
			const { indicator } = setup({ ...row, inToggle: true });
			expect(indicator.state.disabled).toBe(row.disabled);
		});

		it.each([{ rootDisabled: true }, { rootDisabled: false }])(
			"outside a toggle, follows the Root's disabled: $rootDisabled",
			({ rootDisabled }) => {
				const { indicator } = setup({ rootDisabled });
				expect(indicator.state.disabled).toBe(rootDisabled);
			},
		);
	});

	it("shows the visibility and its transition in its state", () => {
		const { passwordField, indicator } = setup();
		expect(indicator.state.revealed).toBe(false);
		expect(indicator.state.transitionStatus).toBe(indicator.transitionStatus);

		passwordField.toggle(CLICK, TOGGLE);
		expect(indicator.state.revealed).toBe(true);
	});
});
