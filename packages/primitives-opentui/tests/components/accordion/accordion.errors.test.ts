import { resetLogs } from "@sohedra/primitives-core/foundation/kernel";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Accordion } from "../../../src/index.js";
import { drawAccordion } from "../../kit/kit-accordion.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import AccordionMisplaced from "./fixtures/accordion-misplaced.svelte";

afterEach(() => {
	vi.restoreAllMocks();
	resetLogs();
});

describe("Accordion", () => {
	it.each([
		{ name: "Item", needs: "Root" },
		{ name: "Header", needs: "Item" },
		{ name: "Trigger", needs: "Item" },
		{ name: "Panel", needs: "Item" },
	] as const)("throws for a $name outside a $needs", async ({ name, needs }) => {
		const props = { part: Accordion[name], inRoot: needs !== "Root" };
		await expect(drawScreen(AccordionMisplaced, props)).rejects.toThrow(
			`Sohedra: <Accordion.${name}> must be placed within <Accordion.${needs}>.`,
		);
	});

	it("tells of a `defaultValue` that changes, which does nothing", async () => {
		const told = vi.spyOn(console, "error").mockImplementation(() => {});
		const { props, act, open } = await drawAccordion({ root: { defaultValue: [] } });
		props.root = { defaultValue: ["Shipping"] };
		await act();
		expect(told).toHaveBeenCalledWith(expect.stringContaining("default value state"));
		expect(open()).toEqual([]);
	});
});
