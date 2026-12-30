import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import { drawEntry } from "../../kit/kit-entry.js";
import TooltipNested from "./fixtures/tooltip-nested.svelte";

async function draw(props: ComponentProps<typeof TooltipNested> = {}) {
	const tooltips = await drawEntry(TooltipNested, props);
	const { act, find, moveTo } = tooltips;
	return {
		...tooltips,
		/** The mouse goes to a place of the card that is only its own. */
		toCard: () => moveTo("card", { dx: 1, dy: 4 }),
		/** The tooltips on the screen. */
		open: () => ["card", "button", "icon"].filter((name) => find(`tip ${name}`)),
		wait: (ms: number) => act(() => new Promise((resolve) => setTimeout(resolve, ms))),
	};
}

describe("Tooltip.Trigger in another", () => {
	it("has only its own tooltip open when the mouse comes straight to it, at any depth", async () => {
		const { hover, wait, open, told } = await draw({ delay: 50 });
		await hover("icon");
		await wait(150);
		expect(open()).toEqual(["icon"]);
		expect(told()).toEqual(["icon:true:trigger-hover"]);
	});

	it("takes over from the one around it, and gives back to it, as the mouse goes in and out", async () => {
		const { hover, toCard, open } = await draw();
		await toCard();
		expect(open()).toEqual(["card"]);
		await hover("button");
		expect(open()).toEqual(["button"]);
		await hover("icon");
		expect(open()).toEqual(["icon"]);
		await toCard();
		expect(open()).toEqual(["card"]);
	});

	it("gives back to the one around it only after that one's delay", async () => {
		const { hover, toCard, wait, open } = await draw({ delay: 300 });
		await hover("button");
		await toCard();
		await wait(100);
		expect(open()).toEqual([]);
		await wait(350);
		expect(open()).toEqual(["card"]);
	});

	it("keeps the one around it from opening once the mouse went on, or back", async () => {
		const { hover, toCard, wait, open, told } = await draw({ delay: 300 });
		await hover("button");
		await toCard();
		await hover("button");
		await wait(400);
		expect(open()).toEqual(["button"]);
		await toCard();
		await hover("page", 45);
		await wait(400);
		expect(open()).toEqual([]);
		expect(told().filter((entry) => entry.startsWith("card"))).toEqual([]);
	});

	it("leaves the mouse to the one around it while it is disabled", async () => {
		const { hover, open } = await draw({ disabled: true });
		await hover("button");
		expect(open()).toEqual(["card"]);
	});

	it("closes one around it that focus opened no earlier than it opens itself", async () => {
		const { press, hover, wait, open } = await draw({ buttonDelay: 300 });
		await press("Tab");
		await hover("button");
		await wait(100);
		expect(open()).toEqual(["card"]);
		await wait(350);
		expect(open()).toEqual(["button"]);
	});

	it("opens its own tooltip alone when Tab reaches it", async () => {
		const { press, wait, open } = await draw();
		for (const name of ["card", "button", "icon"]) {
			await press("Tab");
			await wait(20);
			expect(open()).toEqual([name]);
		}
	});
});
