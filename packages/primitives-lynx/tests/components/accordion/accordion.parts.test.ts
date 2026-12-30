import { render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import {
	byId,
	classesOf,
	drawPhone,
	isShown,
	layOutContent,
	tap,
} from "../../kit/kit-accordion.js";
import AccordionOwnParts from "./fixtures/accordion-own-parts.svelte";

const PARTS = ["returns", "returns-header", "returns-trigger", "returns-panel"];

describe("Accordion's parts", () => {
	it("have classes for their item's state", async () => {
		await drawPhone({ defaultValue: ["returns"], disabled: true, orientation: "horizontal" });
		expect(classesOf("accordion")).toEqual(["ui-disabled", "ui-orientation-horizontal"]);
		for (const id of PARTS) {
			expect(classesOf(id)).toEqual(
				expect.arrayContaining([
					id === "returns-trigger" ? "ui-panel-open" : "ui-open",
					"ui-index-1",
					"ui-disabled",
					"ui-orientation-horizontal",
				]),
			);
		}
		expect(classesOf("shipping")).toEqual(expect.arrayContaining(["ui-closed", "ui-index-0"]));
		expect(classesOf("shipping-trigger")).not.toContain("ui-panel-open");
	});

	it("count their item anew when the app puts one before it", async () => {
		const { rerender } = await drawPhone({ defaultValue: ["returns"] });
		await rerender({ names: ["payment", "shipping", "returns"] });
		expect(PARTS.map((id) => classesOf(id).includes("ui-index-2"))).toEqual(PARTS.map(() => true));
	});

	it("are the app's own elements and buttons, which take a tap once", async () => {
		const log: string[] = [];
		await render(AccordionOwnParts, { props: { log } });
		expect([byId("order-trigger").text, byId("order-state").text]).toEqual(["Order ▲", "0 open"]);
		expect(byId("order-panel").tag).toBe("scroll-view");
		await layOutContent("order-panel");
		await tap("order-trigger");
		expect([byId("order-trigger").text, byId("order-state").text]).toEqual(["Order ▼", "0 closed"]);
		expect([isShown("order-panel"), log]).toEqual([false, ["order"]]);
	});

	it("leave the controls in a panel and in a trigger their own taps", async () => {
		const log: string[] = [];
		await render(AccordionOwnParts, { props: { log } });
		await tap("copy");
		await tap("print");
		expect(log).toEqual(["copy", "print"]);
		expect([isShown("order-panel"), isShown("invoice-panel")]).toEqual([true, false]);
	});

	it("work for an accordion in a panel by themselves", async () => {
		await render(AccordionOwnParts);
		await tap("invoice-trigger");
		await tap("taxes-trigger");
		expect([isShown("invoice-panel"), isShown("taxes-panel")]).toEqual([true, true]);
		expect(classesOf("taxes")).toContain("ui-index-1");
		await tap("taxes-trigger");
		expect([isShown("invoice-panel"), isShown("taxes-panel")]).toEqual([true, false]);
	});
});
