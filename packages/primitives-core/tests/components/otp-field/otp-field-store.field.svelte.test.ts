// OTPFieldStore on a platform whose slots only show the value, which one text field takes: a phone.
import { describe, expect, it, vi } from "vitest";

import { createOTPField, event } from "../../kit/kit-otp-field.svelte.js";

describe("OTPFieldStore with one text field under every slot", () => {
	const fieldElement = { name: "field" };

	it("takes the field's whole text, and says whether the field may keep it", () => {
		const onValueChange = vi.fn();
		const onValueInvalid = vi.fn();
		const { store } = createOTPField({ onValueChange, onValueInvalid }, { fieldElement });
		const { fieldInput } = store.textEntry;
		expect(fieldInput("12", event)).toBe(true);
		expect(fieldInput("1", event)).toBe(true);
		expect(onValueChange.mock.calls.map(([value, { reason }]) => [value, reason])).toEqual([
			["12", "input-change"],
			["1", "input-clear"],
		]);
		expect(fieldInput("1x", event)).toBe(false);
		expect(onValueInvalid).toHaveBeenCalledWith("1x", expect.anything());
		expect(fieldInput("123", event)).toBe(true);
		expect(fieldInput("12345", event)).toBe(false);
		expect(store.value).toBe("1234");
	});

	it("puts a whole code that was added after the value in its place", () => {
		const onValueChange = vi.fn();
		const { store } = createOTPField({ defaultValue: "12", onValueChange }, { fieldElement });
		expect(store.textEntry.fieldInput("12345", event, "input-paste")).toBe(false);
		expect(store.value).toBe("1234");
		expect(store.textEntry.fieldInput("12345678", event, "input-paste")).toBe(false);
		expect(store.value).toBe("5678");
		expect(onValueChange.mock.lastCall![1]).toMatchObject({ reason: "input-paste" });
	});

	it("keeps the value while it is read-only, and when the change is canceled", () => {
		const readOnly = createOTPField({ defaultValue: "1", readOnly: true }, { fieldElement }).store;
		expect(readOnly.textEntry.fieldInput("12", event)).toBe(false);
		const onValueChange = (_value: string, details: { cancel(): void }) => details.cancel();
		const { store } = createOTPField({ defaultValue: "1", onValueChange }, { fieldElement });
		expect(store.textEntry.fieldInput("12", event)).toBe(false);
		expect(store.value).toBe("1");
	});

	it("gives the field the focus of any slot", () => {
		const { store, focus } = createOTPField({}, { fieldElement });
		store.focusSlot(2);
		expect(focus).toHaveBeenCalledWith(fieldElement, { select: true });
		expect(store.link.element).toBe(fieldElement);
	});
});
