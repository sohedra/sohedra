// Accordion's value on Lynx: one item is open at a time, or several with `multiple`; an item can
// refuse to open, and knows its place among the others.
import { render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import type { AccordionItemChangeEventDetails } from "../../../src/index.js";
import AccordionDemo from "./fixtures/accordion-demo.svelte";

const cancel = (_open: boolean, details: AccordionItemChangeEventDetails) => details.cancel();

const value = () => screen.getByTestId("value").text;
const tap = (name: string) => userEvent.tap(screen.getByTestId(`${name}-trigger`));

describe("Accordion", () => {
	it("closes the open item as another opens", async () => {
		await render(AccordionDemo);
		await tap("one");
		expect(value()).toBe("one");
		await tap("two");
		expect(value()).toBe("two");
		expect(screen.getByTestId("two").attribute("class")).toContain("ui-open");
		expect(screen.getByTestId("one").attribute("class")).toContain("ui-closed");
		await expect.poll(() => screen.queryByTestId("one-panel")).toBeNull();
		await tap("two");
		expect(value()).toBe("none");
	});

	it("keeps several open with multiple", async () => {
		await render(AccordionDemo, { props: { multiple: true } });
		await tap("one");
		await tap("two");
		expect(value()).toBe("one+two");
	});

	it("stays as it is when an item's onOpenChange cancels", async () => {
		await render(AccordionDemo, { props: { items: { one: { onOpenChange: cancel } } } });
		await tap("one");
		expect(value()).toBe("none");
	});

	it.each([{ disabled: true }, { items: { one: { disabled: true } } }])(
		"ignores a press with %o",
		async (props) => {
			await render(AccordionDemo, { props });
			await tap("one");
			expect(value()).toBe("none");
			expect(screen.getByTestId("one-trigger").attribute("accessibility-traits")).toBe(
				"button,disabled",
			);
		},
	);

	it("numbers its items again when one comes before them", async () => {
		const { rerender } = await render(AccordionDemo);
		expect(screen.getByTestId("two").attribute("class")).toContain("ui-index-1");
		await rerender({ names: ["zero", "one", "two"] });
		expect(screen.getByTestId("two").attribute("class")).toContain("ui-index-2");
		expect(screen.getByTestId("one-trigger").text).toBe("1 one");
	});

	it("reads its headers as headings", async () => {
		await render(AccordionDemo);
		const header = screen.getByTestId("one-header");
		expect(header.attribute("accessibility-traits")).toBe("header");
		expect(header.attribute("accessibility-heading")).toBe(true);
	});
});
