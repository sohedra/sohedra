// RadioGroup in the terminal: one stop for Tab, whose arrows move and select; its field is focused until
// focus leaves the group, and touched then.
import { describe, expect, it } from "vitest";

import { drawnText } from "../../kit/kit-app.js";
import RadioGroupDemo from "./fixtures/radio-group-demo.svelte";

async function draw(props: Record<string, unknown> = {}) {
	const { setup, frame } = await drawnText(RadioGroupDemo, props);
	return {
		setup,
		keys: setup.mockInput,
		frame,
		focus: (id: string) => setup.renderer.root.findDescendantById(id)!.focus(),
		focused: () => setup.renderer.currentFocusedRenderable?.id,
		value: async () => (await frame()).split("\n").at(-2),
	};
}

describe("RadioGroup", () => {
	it("selects the radio an arrow moves to, past a disabled one", async () => {
		const { keys, focus, focused, value } = await draw({ value: "small", off: ["medium"] });
		focus("small");
		keys.pressArrow("down");
		expect(focused()).toBe("large");
		expect(await value()).toBe("large");
	});

	it("selects with Space and by a click on its label, and not with Enter", async () => {
		const { setup, keys, focus, value } = await draw();
		focus("medium");
		keys.pressEnter();
		expect(await value()).toBe("nothing");
		keys.pressKey(" ");
		expect(await value()).toBe("medium");
		await setup.mockMouse.click(2, setup.renderer.root.findDescendantById("large-label")!.y);
		expect(await value()).toBe("large");
	});

	it("is one stop for Tab, at the selected radio", async () => {
		const { keys, focus, focused, frame } = await draw({ value: "medium" });
		focus("reset");
		keys.pressTab();
		await frame();
		expect(focused()).toBe("medium");
		keys.pressTab();
		await frame();
		expect(focused()).toBe("submit");
	});

	it("keeps its field focused inside, and touches it on the way out", async () => {
		const { focus, frame } = await draw({ value: "small" });
		focus("small");
		focus("medium");
		await new Promise((resolve) => setTimeout(resolve, 10));
		expect(await frame()).toContain("untouched focused");
		focus("submit");
		await expect.poll(frame).toContain("touched unfocused");
	});

	it("blocks its form until one is selected, when it must be", async () => {
		const { keys, focus, frame } = await draw({ required: true });
		focus("submit");
		keys.pressEnter();
		expect(await frame()).toContain("Choose one");
		focus("small");
		keys.pressKey(" ");
		focus("submit");
		keys.pressEnter();
		expect(await frame()).toContain('{"size":"small"}');
	});

	it("blocks its form when its value is none of its radios", async () => {
		const { keys, focus, frame } = await draw({
			required: true,
			value: "medium",
			sizes: ["small", "large"],
		});
		focus("submit");
		keys.pressEnter();
		expect(await frame()).toContain("Choose one");
	});
});
