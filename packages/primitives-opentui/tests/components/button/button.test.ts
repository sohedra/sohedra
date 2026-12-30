import { MouseButtons } from "@opentui/core/testing";
import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import { drawEntry } from "../../kit/kit-entry.js";
import ButtonApp from "./fixtures/button-app.svelte";
import ButtonRendered from "./fixtures/button-rendered.svelte";

async function draw(props: ComponentProps<typeof ButtonApp> = {}) {
	const app = await drawEntry(ButtonApp, props);
	return {
		...app,
		/** Clicks the button, then presses Enter and Space on it. */
		pressAll: async () => {
			await app.click("save");
			await app.focus("save");
			await app.press("Enter");
			await app.press("Space");
		},
	};
}

describe("Button", () => {
	it("is pressed by a click, Enter and Space, and says by which", async () => {
		const { pressAll, focused, told } = await draw();
		await pressAll();
		expect(told()).toEqual(["up", "return", "space"]);
		expect(focused()).toBe("save");
	});

	it("is pressed once by a key that is held down", async () => {
		const { focus, act, setup, told } = await draw();
		await focus("save");
		// Enter, then twice what a terminal sends while it is held.
		for (const sequence of ["\u001b[13;1:1u", "\u001b[13;1:2u", "\u001b[13;1:2u"]) {
			await act(() => setup.renderer.stdin.emit("data", Buffer.from(sequence)));
		}
		expect(told()).toEqual(["return"]);
	});

	it("is pressed neither by another button nor by a press that ends or begins beside it", async () => {
		const { hold, moveTo, letGo, told } = await draw();
		await hold("save", { button: MouseButtons.RIGHT });
		await letGo("save", { button: MouseButtons.RIGHT });
		await hold("save");
		await moveTo("after");
		await letGo("after");
		await hold("after");
		await moveTo("save");
		await letGo("save");
		expect(told()).toEqual([]);
	});

	it("is pressed by nothing while it is disabled, says so, and Tab passes it", async () => {
		const { props, act, pressAll, focus, press, focused, linesOf, told } = await draw({
			save: { disabled: true },
		});
		await pressAll();
		expect(told()).toEqual([]);
		expect(linesOf("save")).toEqual(["(Save)"]);
		await focus("before");
		await press("Tab");
		expect(focused()).toBe("after");
		props.save = {};
		await act();
		await pressAll();
		expect(told()).toHaveLength(3);
		expect(linesOf("save")).toEqual(["Save"]);
	});

	it("takes focus while it is disabled with `focusableWhenDisabled`, and hears the mouse over it", async () => {
		const heard: string[] = [];
		const { pressAll, focus, press, focused, hover, told } = await draw({
			save: {
				disabled: true,
				focusableWhenDisabled: true,
				onMouseOver: () => void heard.push("over"),
			},
		});
		await pressAll();
		await focus("before");
		await press("Tab");
		expect(focused()).toBe("save");
		await press("Tab");
		expect(focused()).toBe("after");
		await hover("save");
		expect(heard).toContain("over");
		expect(told()).toEqual([]);
	});

	it.each([
		{ focusableWhenDisabled: true, goesTo: "save" },
		{ focusableWhenDisabled: false, goesTo: null },
	])(
		"leaves the focus on $goesTo as its press disables it, with `focusableWhenDisabled={$focusableWhenDisabled}`",
		async ({ focusableWhenDisabled, goesTo }) => {
			const { focus, press, focused, told } = await draw({
				save: { focusableWhenDisabled },
				disablesItself: true,
			});
			await focus("save");
			await press("Enter");
			await press("Enter");
			expect(told()).toEqual(["return"]);
			expect(focused()).toBe(goesTo);
		},
	);

	it("is no stop for Tab as a stepper at its limit either", async () => {
		const { click, focus, press, focused, told } = await drawEntry(ButtonRendered, { max: 2 });
		await click("up");
		await click("up");
		expect(told()).toEqual(["size:2"]);
		await focus("before");
		await press("Tab");
		expect(focused()).toBe("more");
	});

	it("is no stop for Tab as a stepper, and is one as a trigger that is off with `focusableWhenDisabled`", async () => {
		const { click, focus, press, focused, told } = await drawEntry(ButtonRendered, {});
		await focus("before");
		await press("Tab");
		expect(focused()).toBe("more");
		await press("Enter");
		await press("Tab");
		expect(focused()).toBe("after");
		await click("up");
		await click("more");
		expect(told()).toEqual(["size:2"]);
	});
});
