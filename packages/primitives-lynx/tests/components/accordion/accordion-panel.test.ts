import { fireEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import {
	answered,
	byId,
	classesOf,
	drawPhone,
	layOutContent,
	tap,
} from "../../kit/kit-accordion.js";
import { startTransitions } from "../../kit/kit-animations.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

const height = (id: string) => byId(id).style("--accordion-panel-height");
/** The panel of an item, also while it is hidden. */
const panelOf = (name: string) => byId(name).children[1];

describe("Accordion.Panel", () => {
	it("is on the page only while its item is open", async () => {
		await drawPhone();
		expect(panelOf("shipping")).toBeUndefined();
		await tap("shipping-trigger");
		expect(byId("shipping-panel").text).toBe("All of shipping.");
		await tap("shipping-trigger");
		expect(panelOf("shipping")).toBeUndefined();
	});

	it("stays hidden on the page while it is closed, when the root keeps the panels", async () => {
		await drawPhone({ keepMounted: true });
		const panel = panelOf("shipping")!;
		expect(panel.style("display")).toBe("none");
		await tap("shipping-trigger");
		expect([byId("shipping-panel"), panel.style("display")]).toEqual([panel, undefined]);
	});

	it("goes by its own `keepMounted` over the root's", async () => {
		const { rerender } = await drawPhone({ keepMounted: true, panel: { keepMounted: false } });
		expect(panelOf("shipping")).toBeUndefined();
		await rerender({ keepMounted: false, panel: { keepMounted: true } });
		expect(panelOf("shipping")!.style("display")).toBe("none");
	});

	it("closes from the size of its content while another opens to its own", async () => {
		await drawPhone({ defaultValue: ["shipping"] });
		await layOutContent("shipping-panel", { height: 60 });
		startTransitions();
		await tap("returns-trigger");
		await layOutContent("returns-panel", { height: 90, width: 300 });
		expect(answered()).toEqual(["shipping", "returns"]);
		expect([height("shipping-panel"), height("returns-panel")]).toEqual(["60px", "90px"]);
		expect(byId("returns-panel").style("--accordion-panel-width")).toBe("300px");
		expect(classesOf("shipping-panel")).toEqual(
			expect.arrayContaining(["ui-closed", "ui-ending-style"]),
		);
		await later(1000);
		expect(answered()).toEqual(["shipping", "returns"]);
		await fireEvent(byId("shipping-panel"), "transitionend");
		await fireEvent(byId("returns-panel"), "transitionend");
		expect(answered()).toEqual(["returns"]);
		expect(height("returns-panel")).toBe("auto");
	});

	it("goes with an accordion that the app takes away as it closes", async () => {
		const { rerender, log } = await drawPhone({ defaultValue: ["shipping"] });
		await layOutContent("shipping-panel");
		startTransitions();
		await tap("shipping-trigger");
		await rerender({ hasAccordion: false });
		await later(6000);
		expect([byId("page").children, log]).toEqual([[], ["close shipping", "[] trigger-press"]]);
	});
});
