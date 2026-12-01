// The part contract of each NumberField part, each in a Root whose `disabled` the suite toggles.
import type { Component } from "svelte";
import { beforeEach, describe, vi } from "vitest";

import { NumberField } from "#lib/components/number-field/index.js";
import type {
	NumberFieldDecrementState,
	NumberFieldGroupState,
	NumberFieldIncrementState,
	NumberFieldInputState,
	NumberFieldRootState,
	NumberFieldScrubAreaCursorState,
	NumberFieldScrubAreaState,
} from "#lib/components/number-field/number-field-types.js";
import { userAgent } from "#lib/foundation/kernel/kernel-user-agent.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import NumberFieldCursorWrapper from "./fixtures/number-field-cursor-wrapper.svelte";
import NumberFieldRootWrapper from "./fixtures/number-field-root-wrapper.svelte";

/** The number-field entry, where the server finds each part. */
const NUMBER_FIELD = new URL("../../../src/components/number-field/index.ts", import.meta.url).href;

const ROOT_WRAPPER = {
	url: new URL("./fixtures/number-field-root-wrapper.svelte", import.meta.url).href,
	name: "default",
};

// Headless Chromium denies the pointer lock on macOS and grants it on Linux, where a ScrubArea's
// press (no Input, so no release) keeps it: the next click reaches the lock's element and the next
// case starts locked. Every case meets a denied lock, as on macOS; WebKit never asks.
beforeEach(() => {
	if (userAgent.engine.webkit) {
		return;
	}
	const pointerLock = vi
		.spyOn(Element.prototype, "requestPointerLock")
		.mockRejectedValue(new DOMException("Pointer lock denied.", "NotAllowedError"));
	return () => pointerLock.mockRestore();
});

const disabledState = {
	attribute: "data-disabled",
	on: { disabled: true },
	off: { disabled: false },
	isOn: (state: { disabled: boolean }) => state.disabled,
};

/** A part placed within a Root, which takes the state props. */
function inRoot<State extends { disabled: boolean }>(
	name: string,
	defaultTag: string,
	extra: Partial<ConformanceSetup<State>> = {},
): ConformanceSetup<State> {
	return {
		part: NumberField[name as keyof typeof NumberField] as unknown as Component<
			Record<string, unknown>
		>,
		wrapper: NumberFieldRootWrapper as Component<ConformanceWrapperProps>,
		defaultTag,
		server: { part: { url: NUMBER_FIELD, name: `NumberField.${name}` }, wrapper: ROOT_WRAPPER },
		state: disabledState,
		...extra,
	};
}

/** NumberField.Root alone; its `disabled` is `data-disabled`. */
const rootSetup: ConformanceSetup<NumberFieldRootState> = {
	part: NumberField.Root as unknown as Component<Record<string, unknown>>,
	defaultTag: "div",
	server: { part: { url: NUMBER_FIELD, name: "NumberField.Root" } },
	state: disabledState,
};

describeConformance("NumberField.Root", () => rootSetup);

const inputSetup = inRoot<NumberFieldInputState>("Input", "input", {
	childless: true,
	axe: { props: { "aria-label": "Amount" } },
});

describeConformance("NumberField.Input", () => inputSetup);

const groupSetup = inRoot<NumberFieldGroupState>("Group", "div");

describeConformance("NumberField.Group", () => groupSetup);

/**
 * The steppers within a Root. A mouse press already steps on `pointerdown`, so preventing the
 * click handler doesn't stop the step: no `readOwnClick`.
 */
const stepperAxe = {
	disable: {
		"aria-valid-attr-value":
			"the wrapper renders no NumberField.Input, so `aria-controls` names an absent id",
		"label-content-name-mismatch":
			"the harness's text child (`on`/`off`) is not the button's label; the default `aria-label` is",
	},
};

const incrementSetup = inRoot<NumberFieldIncrementState>("Increment", "button", {
	axe: stepperAxe,
});

describeConformance("NumberField.Increment", () => incrementSetup);

const decrementSetup = inRoot<NumberFieldDecrementState>("Decrement", "button", {
	axe: stepperAxe,
});

describeConformance("NumberField.Decrement", () => decrementSetup);

const scrubAreaSetup = inRoot<NumberFieldScrubAreaState>("ScrubArea", "span");

describeConformance("NumberField.ScrubArea", () => scrubAreaSetup);

/**
 * NumberField.ScrubAreaCursor within a scrubbing ScrubArea. It renders on the client only, and
 * takes `pointer-events: auto` so the suite can click it (it has `pointer-events: none` of its own).
 */
const cursorSetup: ConformanceSetup<NumberFieldScrubAreaCursorState> = {
	part: NumberField.ScrubAreaCursor as unknown as Component<Record<string, unknown>>,
	wrapper: NumberFieldCursorWrapper as Component<ConformanceWrapperProps>,
	props: { style: "pointer-events: auto" },
	defaultTag: "span",
	server: {
		part: { url: NUMBER_FIELD, name: "NumberField.ScrubAreaCursor" },
		wrapper: {
			url: new URL("./fixtures/number-field-cursor-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
	state: disabledState,
	clientOnly: true,
};

// The cursor doesn't render in WebKit, which has no pointer lock.
describe.skipIf(userAgent.engine.webkit)("on engines with pointer lock", () => {
	describeConformance("NumberField.ScrubAreaCursor", () => cursorSetup);
});
