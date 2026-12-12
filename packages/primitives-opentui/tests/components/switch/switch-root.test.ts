// Switch.Root on the terminal: a left click toggles it, when the press ends on the switch it began
// on, and so do Enter and Space once it has focus; another button or a canceled change leaves it.
import { MouseButton } from "@opentui/core";
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import type { SwitchRootChangeEventDetails } from "../../../src/index.js";
import { drawn } from "../../kit/kit-app.js";
import SwitchDemo from "./fixtures/switch-demo.svelte";

type Change = { checked: boolean; details: SwitchRootChangeEventDetails };

async function drawSwitch(
	props: { changes?: Change[]; cancel?: boolean; disabled?: boolean } = {},
) {
	const setup = await drawn(SwitchDemo, { changes: [], ...props });
	await setup.renderOnce();
	return {
		setup,
		async frame() {
			flushSync();
			await setup.renderOnce();
			return setup.captureCharFrame().split("\n")[0]!.trimEnd();
		},
	};
}

describe("Switch.Root", () => {
	it("toggles on a left click, and says so to `onCheckedChange`", async () => {
		const changes: Change[] = [];
		const sw = await drawSwitch({ changes });
		await sw.setup.mockMouse.click(1, 0);
		expect(await sw.frame()).toBe("[on]");
		await sw.setup.mockMouse.click(1, 0, MouseButton.RIGHT);
		expect(await sw.frame()).toBe("[on]");
		expect(changes.map(({ checked, details }) => [checked, details.reason])).toEqual([
			[true, "none"],
		]);
	});

	it("toggles only when the press ends on the switch", async () => {
		const sw = await drawSwitch();
		await sw.setup.mockMouse.drag(1, 0, 20, 4);
		expect(await sw.frame()).toBe("[off]");
	});

	it("keeps its state when the change is canceled", async () => {
		const sw = await drawSwitch({ cancel: true });
		await sw.setup.mockMouse.click(1, 0);
		expect(await sw.frame()).toBe("[off]");
	});

	it("toggles on Enter and on Space, once focused", async () => {
		const changes: Change[] = [];
		const sw = await drawSwitch({ changes });
		await sw.setup.mockMouse.click(1, 0);
		sw.setup.mockInput.pressEnter();
		expect(await sw.frame()).toBe("[off]");
		sw.setup.mockInput.pressKey(" ");
		expect(await sw.frame()).toBe("[on]");
		sw.setup.mockInput.pressKey("a");
		expect(await sw.frame()).toBe("[on]");
		expect(changes.map(({ checked, details }) => [checked, details.reason])).toEqual([
			[true, "none"],
			[false, "none"],
			[true, "none"],
		]);
	});

	it("takes no focus while disabled", async () => {
		const sw = await drawSwitch({ disabled: true });
		await sw.setup.mockMouse.click(1, 0);
		expect(sw.setup.renderer.currentFocusedRenderable).toBeNull();
	});
});
