// The part contract of PasswordField's parts in a Root whose `disabled` or visibility the suite
// toggles, and the field-control suite for its Input, rendered as itself and through an Input part.
import type { Component } from "svelte";
import { userEvent } from "vitest/browser";

import { PasswordField } from "#lib/components/password-field/index.js";
import type {
	PasswordFieldGroupState,
	PasswordFieldInputState,
	PasswordFieldToggleIndicatorState,
	PasswordFieldToggleState,
} from "#lib/components/password-field/index.js";

import { describeFieldControl } from "../../conformance/conformance-field-control.js";
import { describeConformance } from "../../conformance/conformance-part.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import PasswordFieldInFieldViaInput from "./fixtures/password-field-in-field-via-input.svelte";
import PasswordFieldInField from "./fixtures/password-field-in-field.svelte";
import PasswordFieldInFormViaInput from "./fixtures/password-field-in-form-via-input.svelte";
import PasswordFieldInForm from "./fixtures/password-field-in-form.svelte";
import PasswordFieldRootWrapper from "./fixtures/password-field-root-wrapper.svelte";

/** The password-field entry, where the server finds each part. */
const PASSWORD_FIELD = new URL("../../../src/components/password-field/index.ts", import.meta.url)
	.href;

const disabledState = {
	attribute: "data-disabled",
	on: { disabled: true },
	off: { disabled: false },
	isOn: (state: { disabled: boolean }) => state.disabled,
};

/** A part of PasswordField in the wrapper's Root, which the suite disables through `disabled`. */
function inRoot<State>(
	name: string,
	part: unknown,
	options: Omit<ConformanceSetup<State>, "part" | "wrapper" | "server">,
): ConformanceSetup<State> {
	return {
		part: part as Component<Record<string, unknown>>,
		wrapper: PasswordFieldRootWrapper as Component<ConformanceWrapperProps>,
		server: {
			part: { url: PASSWORD_FIELD, name },
			wrapper: {
				url: new URL("./fixtures/password-field-root-wrapper.svelte", import.meta.url).href,
				name: "default",
			},
		},
		...options,
	};
}

describeConformance("PasswordField.Group", () =>
	inRoot<PasswordFieldGroupState>("PasswordField.Group", PasswordField.Group, {
		defaultTag: "div",
		state: disabledState,
	}),
);

describeConformance("PasswordField.Input", () =>
	inRoot<PasswordFieldInputState>("PasswordField.Input", PasswordField.Input, {
		defaultTag: "input",
		childless: true,
		state: disabledState,
		axe: { props: { "aria-label": "Password" } },
	}),
);

// The Toggle's own click turns its state on: the visibility, which the wrapper's Root holds.
describeConformance("PasswordField.Toggle", () =>
	inRoot<PasswordFieldToggleState>("PasswordField.Toggle", PasswordField.Toggle, {
		defaultTag: "button",
		state: {
			attribute: "data-revealed",
			on: { revealed: true },
			off: { revealed: false },
			isOn: (state) => state.revealed,
		},
		readOwnClick: (element) => element.getAttribute("aria-pressed"),
	}),
);

describeConformance("PasswordField.ToggleIndicator", () =>
	inRoot<PasswordFieldToggleIndicatorState>(
		"PasswordField.ToggleIndicator",
		PasswordField.ToggleIndicator,
		{ defaultTag: "span", state: disabledState },
	),
);

const passwordControl = {
	role: "textbox" as const,
	fill: (control: Parameters<typeof userEvent.fill>[0]) => userEvent.fill(control, "a"),
	clear: (control: Parameters<typeof userEvent.clear>[0]) => userEvent.clear(control),
	setNative: (container: HTMLElement, events: readonly ("input" | "change")[]) => {
		const input = container.querySelector("input")!;
		input.value = "a";
		for (const type of events) {
			input.dispatchEvent(new Event(type, { bubbles: true }));
		}
	},
	nativeFilled: (container: HTMLElement) => container.querySelector("input")!.value !== "",
};

describeFieldControl("PasswordField.Input", () => ({
	...passwordControl,
	inField: PasswordFieldInField,
	inForm: PasswordFieldInForm,
}));

describeFieldControl("PasswordField.Input rendered as an Input", () => ({
	...passwordControl,
	inField: PasswordFieldInFieldViaInput,
	inForm: PasswordFieldInFormViaInput,
}));
