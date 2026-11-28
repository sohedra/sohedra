// The shared suites Field's parts run: the part contract for each part, in a Field.Root where it
// needs one, and the field-control suite for Field.Control.

import type { Component } from "svelte";
import { userEvent } from "vitest/browser";

import FieldControl from "#lib/components/field/field-control.svelte";
import FieldDescription from "#lib/components/field/field-description.svelte";
import FieldError from "#lib/components/field/field-error.svelte";
import FieldItem from "#lib/components/field/field-item.svelte";
import FieldLabel from "#lib/components/field/field-label.svelte";
import FieldRoot from "#lib/components/field/field-root.svelte";
import type {
	FieldRootState,
	FieldControlState,
	FieldLabelState,
	FieldDescriptionState,
	FieldErrorState,
	FieldItemState,
} from "#lib/components/field/index.js";

import { describeFieldControl } from "../../conformance/conformance-field-control.js";
import { describeConformance } from "../../conformance/conformance-part.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
	OwnHandler,
} from "../../conformance/conformance-setup.js";
import FieldDemo from "./fixtures/field-demo.svelte";
import FieldInForm from "./fixtures/field-in-form.svelte";
import FieldRootWrapper from "./fixtures/field-root-wrapper.svelte";

const wrapperExport = {
	url: new URL("./fixtures/field-root-wrapper.svelte", import.meta.url).href,
	name: "default",
};

const rootSetup: ConformanceSetup<FieldRootState> = {
	part: FieldRoot as Component<Record<string, unknown>>,
	defaultTag: "div",
	state: {
		attribute: "data-disabled",
		on: { disabled: true },
		off: { disabled: false },
		isOn: (state) => state.disabled,
	},
	server: {
		part: {
			url: new URL("../../../src/components/field/field-root.svelte", import.meta.url).href,
			name: "default",
		},
	},
};

describeConformance("Field.Root", () => rootSetup);

/** Field.Control's own handlers: what each does shows in the field's data attributes. */
const controlHandlers: Record<string, OwnHandler> = {
	focus: {
		fire: async (element) => {
			element.blur();
			element.focus();
		},
		read: (element) => element.hasAttribute("data-focused"),
	},
	blur: {
		fire: async (element) => {
			element.focus();
			element.blur();
		},
		read: (element) => element.hasAttribute("data-touched"),
	},
	input: {
		fire: async (element) => {
			element.focus();
			await userEvent.keyboard("a");
		},
		read: (element) => element.hasAttribute("data-filled"),
	},
	change: {
		fire: async (element) => {
			// A `change` with no typing, as autofill sends it.
			(element as HTMLInputElement).value = "a";
			element.dispatchEvent(new Event("change", { bubbles: true }));
		},
		read: (element) => element.hasAttribute("data-filled"),
	},
};

const controlSetup: ConformanceSetup<FieldControlState> = {
	part: FieldControl as Component<Record<string, unknown>>,
	wrapper: FieldRootWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "input",
	childless: true,
	state: {
		attribute: "data-disabled",
		on: { disabled: true },
		off: { disabled: false },
		isOn: (state) => state.disabled,
	},
	axe: { props: { "aria-label": "Field" } },
	ownHandlers: controlHandlers,
	server: {
		part: {
			url: new URL("../../../src/components/field/field-control.svelte", import.meta.url).href,
			name: "default",
		},
		wrapper: wrapperExport,
	},
};

describeConformance("Field.Control", () => controlSetup);

describeFieldControl("Field.Control", () => ({
	role: "textbox",
	inField: FieldDemo,
	inForm: FieldInForm,
	fill: (control) => userEvent.fill(control, "a"),
	clear: (control) => userEvent.clear(control),
	setNative: (container, events) => {
		const input = container.querySelector("input")!;
		input.value = "a";
		for (const type of events) {
			input.dispatchEvent(new Event(type, { bubbles: true }));
		}
	},
	nativeFilled: (container) => container.querySelector("input")!.value !== "",
}));

const labelSetup: ConformanceSetup<FieldLabelState> = {
	part: FieldLabel as Component<Record<string, unknown>>,
	wrapper: FieldRootWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "label",
	state: {
		attribute: "data-disabled",
		on: { disabled: true },
		off: { disabled: false },
		isOn: (state) => state.disabled,
	},
	server: {
		part: {
			url: new URL("../../../src/components/field/field-label.svelte", import.meta.url).href,
			name: "default",
		},
		wrapper: wrapperExport,
	},
};

describeConformance("Field.Label", () => labelSetup);

const descriptionSetup: ConformanceSetup<FieldDescriptionState> = {
	part: FieldDescription as Component<Record<string, unknown>>,
	wrapper: FieldRootWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "p",
	state: {
		attribute: "data-disabled",
		on: { disabled: true },
		off: { disabled: false },
		isOn: (state) => state.disabled,
	},
	server: {
		part: {
			url: new URL("../../../src/components/field/field-description.svelte", import.meta.url).href,
			name: "default",
		},
		wrapper: wrapperExport,
	},
};

describeConformance("Field.Description", () => descriptionSetup);

const errorSetup: ConformanceSetup<FieldErrorState> = {
	part: FieldError as Component<Record<string, unknown>>,
	wrapper: FieldRootWrapper as Component<ConformanceWrapperProps>,
	// `match` always renders it.
	props: { match: true },
	defaultTag: "div",
	state: {
		attribute: "data-disabled",
		on: { disabled: true },
		off: { disabled: false },
		isOn: (state) => state.disabled,
	},
	server: {
		part: {
			url: new URL("../../../src/components/field/field-error.svelte", import.meta.url).href,
			name: "default",
		},
		wrapper: wrapperExport,
	},
};

describeConformance("Field.Error", () => errorSetup);

const itemSetup: ConformanceSetup<FieldItemState> = {
	part: FieldItem as Component<Record<string, unknown>>,
	wrapper: FieldRootWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	state: {
		attribute: "data-disabled",
		on: { disabled: true },
		off: { disabled: false },
		isOn: (state) => state.disabled,
	},
	server: {
		part: {
			url: new URL("../../../src/components/field/field-item.svelte", import.meta.url).href,
			name: "default",
		},
		wrapper: wrapperExport,
	},
};

describeConformance("Field.Item", () => itemSetup);
