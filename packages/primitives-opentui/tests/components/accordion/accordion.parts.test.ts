import { describe, expect, it } from "vitest";

import type { AccordionRootProps } from "../../../src/index.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import AccordionNested from "./fixtures/accordion-nested.svelte";
import AccordionStates from "./fixtures/accordion-states.svelte";

/** Two items, the second disabled, with every state their parts were given in `told`. */
async function draw(root: Partial<AccordionRootProps<string>> = {}) {
	const told: Record<string, object[]> = {};
	const screen = await drawScreen(AccordionStates, { root, told });
	return { ...screen, last: (part: string) => told[part]?.at(-1), told };
}

describe("Accordion's parts", () => {
	it("are told what is open, disabled and hidden, and where their item is", async () => {
		const { click, last } = await draw({ orientation: "horizontal" });
		const root = { disabled: false, orientation: "horizontal" };
		expect(last("Root")).toEqual({ ...root, value: [] });
		const closed = { ...root, value: [], open: false, hidden: true, index: 0 };
		for (const part of ["Item", "Header", "Trigger", "Panel"]) {
			expect(last(`first ${part}`)).toMatchObject(closed);
			expect(last(`second ${part}`)).toMatchObject({ ...closed, disabled: true, index: 1 });
		}
		await click("first");
		expect(last("Root")).toEqual({ ...root, value: ["first"] });
		for (const part of ["Item", "Header", "Trigger", "Panel"]) {
			const open = { ...root, value: ["first"], open: true, hidden: false, index: 0 };
			expect(last(`first ${part}`)).toMatchObject(open);
			expect(last(`second ${part}`)).toMatchObject({ open: false, hidden: true });
		}
	});

	it("are told that a panel opens and closes, which it does at once", async () => {
		const { click, last } = await draw();
		await click("first");
		expect(last("first Panel")).toMatchObject({ transitionStatus: "idle" });
		await click("first");
		expect(last("first Panel")).toMatchObject({ transitionStatus: undefined, hidden: true });
	});
});

describe("Accordion in a panel of another", () => {
	it("opens and closes its own items only, and a collapsible there its own panel", async () => {
		const { click, focus, press, log, linesOf } = await drawScreen(AccordionNested, {});
		await click("outer");
		await click("inner");
		await focus("more");
		await press("Enter");
		expect(linesOf("details")).toEqual(["All of it"]);
		await press("Enter");
		expect(linesOf("details")).toBeNull();
		await focus("inner");
		await press("Enter");
		expect(linesOf("inner panel")).toBeNull();
		expect(linesOf("outer panel")).not.toBeNull();
		expect(log).toEqual(["outer:a", "inner:a", "more:true", "more:false", "inner:"]);
	});

	it("closes the item a collapsible's trigger in its panel is in", async () => {
		const { click, log, linesOf } = await drawScreen(AccordionNested, {});
		await click("outer");
		await click("inner");
		await click("close");
		expect(linesOf("inner panel")).toBeNull();
		expect(linesOf("outer panel")).not.toBeNull();
		expect(log).toEqual(["outer:a", "inner:a", "inner:"]);
	});
});
