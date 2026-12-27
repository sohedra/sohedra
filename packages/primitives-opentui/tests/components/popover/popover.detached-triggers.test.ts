// Popover's triggers outside its Root in the terminal: a handle opens the popover with the trigger's
// payload, one trigger takes over from another, and a close can keep the popup mounted.
import { describe, expect, it } from "vitest";

import { drawn } from "../../kit/kit-app.js";
import { drawDetached } from "../../kit/kit-popover.js";
import PopoverOrphan from "./fixtures/popover-orphan.svelte";

describe("Popover's detached triggers", () => {
	it("open the popover with their payload, and close it", async () => {
		const popover = await drawDetached();
		await popover.click(0, 0);
		expect((await popover.frame()).split("\n")[0]).toMatch(/^One +first$/);
		await popover.click(0, 1);
		expect((await popover.frame()).split("\n")[1]).toMatch(/^Two +second moved$/);
		await popover.click(0, 1);
		expect((await popover.frame()).split("\n").slice(0, 2)).toEqual(["One", "Two"]);
		expect(popover.changes).toEqual([
			"true trigger-press",
			"true trigger-press",
			"false trigger-press",
		]);
	});

	it("keep the popup mounted after a close that asked for it, until unmount()", async () => {
		const popover = await drawDetached({ keeps: true });
		await popover.click(0, 0);
		await popover.click(0, 0);
		expect(popover.changes.at(-1)).toBe("false trigger-press");
		expect(await popover.frame()).toContain("first");
		await popover.click(0, 6);
		expect(await popover.frame()).not.toContain("first");
	});

	it("need a Root or a handle", async () => {
		await expect(drawn(PopoverOrphan, {})).rejects.toThrow(/Popover\.Trigger/);
	});
});
