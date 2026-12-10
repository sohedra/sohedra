// NumberFieldScrubAreaStore on the fake platform: when a scrub starts, how pointer moves step the
// value along the area's axis, and what the release and an unmount mid-scrub commit.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import {
	NumberFieldScrubAreaStore,
	NumberFieldStore,
	type NumberFieldStoreProps,
} from "../../../src/components/number-field/index.js";
import { NULL_FIELD, NULL_FIELDSET, NULL_LABELABLE } from "../../../src/foundation/form/index.js";
import { bound, type PlatformTypes } from "../../../src/foundation/kernel/index.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform } from "../../kit/kit-fake-platform.js";
import { intlLocale } from "../../kit/kit-intl-locale.js";

type MutableProps = { -readonly [K in keyof NumberFieldStoreProps<PlatformTypes>]?: unknown } & {
	value?: number | null | undefined;
};

const event = { type: "pointermove" };

/** A number field and a scrub area of it, as NumberField.Root and ScrubArea build them. */
function setup(
	initial: MutableProps = {},
	area: { direction?: "horizontal" | "vertical"; pixelSensitivity?: number } = {},
) {
	const props = $state<MutableProps>({ locale: "en-US", ...initial });
	const platform = createFakePlatform({ locale: intlLocale });
	let field!: NumberFieldStore;
	let scrub!: NumberFieldScrubAreaStore;
	root(() => {
		field = new NumberFieldStore(() => props as NumberFieldStoreProps<PlatformTypes>, {
			value: bound(
				() => props.value,
				(next) => (props.value = next),
			),
			field: NULL_FIELD,
			fieldset: NULL_FIELDSET,
			labelable: NULL_LABELABLE,
			defaultId: "input",
			platform,
		});
		scrub = new NumberFieldScrubAreaStore(
			() => ({ direction: area.direction, pixelSensitivity: area.pixelSensitivity }),
			{ root: field },
		);
	});
	flushSync();
	return { props, field, scrub };
}

describe("NumberFieldScrubAreaStore", () => {
	it("starts scrubbing on a press, for the area and its field", () => {
		const { field, scrub } = setup({ value: 0 });
		expect(scrub.start(false)).toBe(true);
		expect(scrub.scrubbing).toBe(true);
		expect(field.scrubbing).toBe(true);
		expect(scrub.touchInput).toBe(false);
	});

	it("refuses a press on a disabled or read-only field", () => {
		expect(setup({ value: 0, disabled: true }).scrub.start(false)).toBe(false);
		expect(setup({ value: 0, readOnly: true }).scrub.start(false)).toBe(false);
	});

	it("steps once the movement reaches the sensitivity, by the move's own movement", () => {
		const { props, scrub } = setup({ value: 0 }, { pixelSensitivity: 3 });
		scrub.start(false);
		scrub.move(2, 0, {}, event);
		expect(props.value).toBe(0);
		scrub.move(2, 0, {}, event);
		expect(props.value).toBe(2);
	});

	it("reads the vertical axis upwards in a vertical area", () => {
		const { props, scrub } = setup({ value: 0 }, { direction: "vertical", pixelSensitivity: 1 });
		scrub.start(false);
		scrub.move(5, -2, {}, event);
		expect(props.value).toBe(2);
	});

	it("steps by the move's own movement exactly from the value it had", () => {
		const { props, scrub } = setup({ value: 0.3, step: 0.1 }, { pixelSensitivity: 1 });
		scrub.start(false);
		// 0.3 - 3 * 0.1 === -5.551115123125783e-17 in binary floating point.
		scrub.move(-3, 0, {}, event);
		expect(props.value).toBe(0);
	});

	it("ignores moves without a press", () => {
		const { props, scrub } = setup({ value: 0 }, { pixelSensitivity: 1 });
		scrub.move(5, 0, {}, event);
		expect(props.value).toBe(0);
	});

	it("commits on release and says whether the pointer moved enough to step", () => {
		const onValueCommitted = vi.fn();
		const { scrub, field } = setup({ value: 0, onValueCommitted }, { pixelSensitivity: 1 });
		scrub.start(false);
		expect(scrub.end(event)).toBe(false);
		expect(onValueCommitted).toHaveBeenCalledWith(0, expect.objectContaining({ reason: "scrub" }));
		scrub.start(false);
		scrub.move(3, 0, {}, event);
		expect(scrub.end(event)).toBe(true);
		expect(onValueCommitted).toHaveBeenLastCalledWith(
			3,
			expect.objectContaining({ reason: "scrub" }),
		);
		expect(field.scrubbing).toBe(false);
	});

	it("stops without a commit when the area unmounts mid-scrub", () => {
		const onValueCommitted = vi.fn();
		const { scrub, field } = setup({ value: 0, onValueCommitted });
		expect(scrub.abort()).toBe(false);
		scrub.start(false);
		expect(scrub.abort()).toBe(true);
		expect(field.scrubbing).toBe(false);
		expect(onValueCommitted).not.toHaveBeenCalled();
	});
});
