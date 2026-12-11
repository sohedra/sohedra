// Popover.Popup on Lynx: hidden until Lynx has measured the anchor and the popup, then
// placed against the anchor, again when the page scrolls, with its arrow once Lynx reports its box.
import { fireEvent, render, screen } from "@sohedra/lynx/testing";
import { describe, expect, it, vi } from "vitest";

import { byId, report, type Box, type Lynx } from "../../kit/kit-layout.js";
import PopoverDemo from "./fixtures/popover-demo.svelte";

/** Opens the outer popover, with its trigger at `trigger` and its popup laid out. */
async function openOuter(
	lynx: Lynx,
	trigger: Box = { left: 24, top: 60, width: 160, height: 40 },
): Promise<Element> {
	await report(byId("page"), { left: 0, top: 0, width: 390, height: 844 });
	await report(byId("outer-trigger"), trigger, lynx);
	await fireEvent.tap(byId("outer-trigger"));
	const content = screen.getByText("Outer popover").parentElement as Element;
	const popup = content.parentElement as Element;
	lynx.setBoundingClientRect(popup, { left: 0, top: 0, width: 200, height: 120 });
	await report(content, { left: 0, top: 0, width: 200, height: 120 });
	return popup;
}

describe("Popover.Popup", () => {
	it("is hidden until measured, then placed below its trigger", async () => {
		const { lynx } = await render(PopoverDemo);
		const popup = await openOuter(lynx);
		await vi.waitFor(() => expect(popup.getAttribute("style")).toContain("opacity: 1"));
		expect(popup.getAttribute("style")).toContain("top: 100px");
	});

	it("follows its trigger when the page scrolls", async () => {
		const { lynx } = await render(PopoverDemo);
		const popup = await openOuter(lynx);
		await vi.waitFor(() => expect(popup.getAttribute("style")).toContain("top: 100px"));
		lynx.setBoundingClientRect(byId("outer-trigger"), {
			left: 24,
			top: 10,
			width: 160,
			height: 40,
		});
		await fireEvent(byId("page"), "scroll", { detail: { scrollTop: 50 } });
		await vi.waitFor(() => expect(popup.getAttribute("style")).toContain("top: 50px"));
	});

	it("places its arrow once Lynx reports the arrow's box", async () => {
		const { lynx } = await render(PopoverDemo);
		const popup = await openOuter(lynx);
		const arrow = popup.firstElementChild as Element;
		await report(arrow, { left: 0, top: 0, width: 12, height: 12 }, lynx);
		await vi.waitFor(() => expect(arrow.getAttribute("style")).toMatch(/left: \d/));
	});

	it.each([
		{ side: "bottom", left: 24, edge: "top", along: "left" },
		{ side: "top", left: 24, edge: "bottom", along: "left" },
		{ side: "right", left: 24, edge: "left", along: "top" },
		{ side: "left", left: 220, edge: "right", along: "top" },
	] as const)(
		"places its arrow on the edge that faces its trigger on the $side",
		async ({ side, left, edge, along }) => {
			const { lynx } = await render(PopoverDemo, { props: { side } });
			const popup = await openOuter(lynx, { left, top: 400, width: 160, height: 40 });
			const arrow = popup.firstElementChild as Element;
			await report(arrow, { left: 0, top: 0, width: 12, height: 12 }, lynx);
			await vi.waitFor(() => {
				const style = arrow.getAttribute("style") ?? "";
				const declarations = style
					.split(";")
					.map((each) => each.trim())
					.filter(Boolean);
				expect(declarations).toHaveLength(2);
				expect(declarations).toContain(`${edge}: -6px`);
				expect(declarations).toContainEqual(expect.stringMatching(new RegExp(`^${along}: [1-9]`)));
			});
		},
	);

	it("doesn't measure again when its content is reported at a new place, the same size", async () => {
		const { lynx } = await render(PopoverDemo);
		const popup = await openOuter(lynx);
		await vi.waitFor(() => expect(popup.getAttribute("style")).toContain("top: 100px"));
		const content = screen.getByText("Outer popover").parentElement as Element;
		const measured = () =>
			lynx.invocations.filter(({ method }) => method === "boundingClientRect").length;
		const before = measured();
		await report(content, { left: 5, top: 100, width: 200, height: 120 });
		expect(measured()).toBe(before);
	});
});
