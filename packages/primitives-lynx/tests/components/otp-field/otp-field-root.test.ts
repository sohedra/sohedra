// OTPField on Lynx: one text field lies over the slots and takes the whole code, which each slot shows
// a character of; an incomplete code blocks its form, and a complete one can submit it.
import {
	fireEvent,
	hostApp,
	render,
	screen,
	userEvent,
	type ScreenElement,
} from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import OtpFieldDemo from "./fixtures/otp-field-demo.svelte";

const root = () => screen.getByTestId("root");
const field = () => root().children.at(-1)!;
/** The slots, which `screen` leaves out: the text field speaks for them. */
const slots = (): readonly ScreenElement[] => root().children.slice(0, -1);
const shown = () =>
	slots()
		.map((slot) => slot.text || "_")
		.join("");
const text = (id: string) => screen.getByTestId(id).text;

describe("OTPField", () => {
	it("shows each character typed in a slot of its own, and goes back", async () => {
		await render(OtpFieldDemo);
		await userEvent.type(field(), "12");
		expect(shown()).toBe("12__");
		expect(text("value")).toBe("12");
		await userEvent.clear(field());
		expect(shown()).toBe("____");
	});

	it("takes no other characters, and none past its end", async () => {
		const onValueInvalid = vi.fn();
		await render(OtpFieldDemo, { props: { onValueInvalid } });
		await userEvent.type(field(), "1a2345");
		expect(shown()).toBe("1234");
		expect(field().text).toBe("1234");
		expect(onValueInvalid.mock.calls.map(([typed]) => typed)).toEqual(["1a", "12345"]);
	});

	it("marks the slot that takes the next character, while it is focused", async () => {
		await render(OtpFieldDemo, { props: { value: "1" } });
		const active = () =>
			slots().findIndex((slot) => String(slot.attribute("class")).includes("ui-active"));
		expect(active()).toBe(-1);
		await fireEvent(field(), "focus", { value: "1" });
		expect(active()).toBe(1);
		await fireEvent(field(), "input", { value: "123", selectionStart: 3, selectionEnd: 3 });
		expect(active()).toBe(3);
		await fireEvent(field(), "blur", { value: "123" });
		await expect.poll(active).toBe(-1);
	});

	it("keeps the caret after its last character", async () => {
		await render(OtpFieldDemo, { props: { value: "123" } });
		const selected = vi.fn();
		hostApp.answer("setSelectionRange", (params) => void selected(params));
		await fireEvent(field(), "selection", { selectionStart: 1, selectionEnd: 1 });
		await fireEvent(field(), "selection", { selectionStart: 3, selectionEnd: 3 });
		// A phone may tell of the caret before the character it is after.
		await fireEvent(field(), "selection", { selectionStart: 4, selectionEnd: 4 });
		// The caret Lynx tells of next is where it was put, and needs nothing.
		expect(selected).toHaveBeenCalledExactlyOnceWith({ selectionStart: 3, selectionEnd: 3 });
	});

	it("blocks its form while it is empty, if it must not be, or incomplete", async () => {
		await render(OtpFieldDemo, { props: { required: true } });
		const focused = vi.fn();
		hostApp.answer("focus", focused);
		await userEvent.tap(screen.getByTestId("submit"));
		expect(text("missing")).toBe("Enter the code");
		expect(focused.mock.calls[0]![1]).toBe(field());
		await userEvent.type(field(), "12");
		await userEvent.tap(screen.getByTestId("submit"));
		expect(text("incomplete")).toBe("Some digits are missing");
		expect(text("sent")).toBe("nothing");
	});

	it("submits its form once it is complete, with autoSubmit", async () => {
		await render(OtpFieldDemo, { props: { autoSubmit: true } });
		await userEvent.type(field(), "1234");
		await expect.poll(() => text("sent")).toBe('{"code":"1234"}');
		await userEvent.tap(screen.getByTestId("reset"));
		expect(shown()).toBe("____");
	});

	it("shows bullets with mask, and gives the field its label", async () => {
		await render(OtpFieldDemo, {
			props: { value: "12", mask: true, "accessibility-label": "Code" },
		});
		expect(shown()).toBe("••__");
		expect(screen.getByLabelText("Code")).toBe(field());
	});

	it("blocks no form while it is read-only, as the user can't complete it", async () => {
		await render(OtpFieldDemo, { props: { value: "12", readOnly: true, required: true } });
		await userEvent.tap(screen.getByTestId("submit"));
		expect(text("sent")).toBe('{"code":"12"}');
	});

	it("isn't focused any more once it is disabled", async () => {
		const { rerender } = await render(OtpFieldDemo);
		await fireEvent(field(), "focus", { value: "" });
		expect(root().attribute("class")).toContain("ui-focused");
		await rerender({ disabled: true });
		expect(root().attribute("class")).not.toContain("ui-focused");
	});
});
