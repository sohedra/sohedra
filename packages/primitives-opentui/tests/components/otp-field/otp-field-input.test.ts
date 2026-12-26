// OTPField in the terminal: a slot for each character, which keys and a paste fill, and Backspace and
// the arrows go back through; an incomplete code blocks its form.
import { describe, expect, it } from "vitest";

import { drawnText } from "../../kit/kit-app.js";
import OtpFieldDemo from "./fixtures/otp-field-demo.svelte";

async function draw(props: Record<string, unknown> = {}) {
	const { setup, frame } = await drawnText(OtpFieldDemo, props);
	const focus = (id: string) => setup.renderer.root.findDescendantById(id)!.focus();
	return {
		setup,
		frame,
		focus,
		keys: setup.mockInput,
		focused: () => setup.renderer.currentFocusedRenderable?.id,
		/** The slots as they are drawn. */
		slots: async () => (await frame()).split("\n")[1],
	};
}

describe("OTPField", () => {
	it("moves on as it is typed, and back with Backspace", async () => {
		const { keys, focus, focused, slots } = await draw();
		focus("slot-0");
		await keys.typeText("1a2");
		expect(await slots()).toBe("1 2");
		expect(focused()).toBe("slot-2");
		keys.pressBackspace();
		expect(await slots()).toBe("1");
		expect(focused()).toBe("slot-1");
	});

	it("moves with the arrows, and replaces the character it is on", async () => {
		const { keys, focus, slots } = await draw({ value: "1234" });
		focus("slot-0");
		keys.pressArrow("right");
		await keys.typeText("9");
		expect(await slots()).toBe("1 9 3 4");
	});

	it("takes a whole code that is pasted", async () => {
		const { keys, focus, focused, slots } = await draw();
		focus("slot-0");
		await keys.pasteBracketedText("12-34");
		expect(await slots()).toBe("1 2 3 4");
		expect(focused()).toBe("slot-3");
	});

	it("is one stop for Tab, at the end of the code, which a click past it goes to", async () => {
		const { setup, keys, focus, focused, frame } = await draw({ value: "12" });
		focus("reset");
		keys.pressTab();
		await frame();
		expect(focused()).toBe("slot-2");
		keys.pressTab();
		await frame();
		expect(focused()).toBe("submit");
		const { x, y } = setup.renderer.root.findDescendantById("slot-3")!;
		await setup.mockMouse.click(x, y);
		expect(focused()).toBe("slot-2");
	});

	it("blocks its form while it is incomplete, and submits with Enter or autoSubmit", async () => {
		const { keys, focus, frame } = await draw();
		focus("slot-0");
		await keys.typeText("12");
		keys.pressEnter();
		expect(await frame()).toContain("Some digits are missing");
		focus("slot-2");
		await keys.typeText("34");
		await frame();
		keys.pressEnter();
		expect(await frame()).toContain('{"code":"1234"}');

		const auto = await draw({ autoSubmit: true });
		auto.focus("slot-0");
		await auto.keys.typeText("5678");
		expect(await auto.frame()).toContain('{"code":"5678"}');
	});

	it("shows bullets with mask", async () => {
		expect(await (await draw({ value: "12", mask: true })).slots()).toBe("• •");
	});

	it("blocks no form while it is read-only, and submits with the keypad's Enter", async () => {
		const { keys, focus, frame } = await draw({ value: "12", readOnly: true, required: true });
		focus("slot-0");
		keys.pressKey("\u001b[57414u");
		expect(await frame()).toContain('{"code":"12"}');
	});
});
