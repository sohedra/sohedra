// The accessibility tree of a ScrollArea on a page, with and without overflow, and the axe checks
// for each: the scrollbars and the corner are hidden from the tree, and a viewport with nothing
// to scroll is out of the tab order.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import { nextFrame } from "../../kit/kit-frames.js";
import ScrollAreaPage from "./fixtures/scroll-area-page.svelte";

describe("ScrollArea accessibility tree", () => {
	it("shows only the content, with the scrollbars and the corner hidden", async () => {
		const screen = await render(ScrollAreaPage);
		await expect.element(screen.getByText("A long list of release notes.")).toBeInTheDocument();
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- paragraph: A long list of release notes.
		`);
	});

	it("shows the same content when nothing overflows", async () => {
		const screen = await render(ScrollAreaPage, { overflow: false });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- paragraph: A long list of release notes.
		`);
	});

	it("keeps a viewport with nothing to scroll out of the tab order", async () => {
		const screen = await render(ScrollAreaPage, { overflow: false });
		await expect.element(screen.getByText("A long list of release notes.")).toBeInTheDocument();
		const viewport = screen.locator.element().querySelector<HTMLElement>("[tabindex]")!;
		await expect.element(viewport).toHaveAttribute("tabindex", "-1");
	});

	it("makes the viewport a tab stop once its content overflows", async () => {
		const screen = await render(ScrollAreaPage);
		await expect.element(screen.getByText("A long list of release notes.")).toBeInTheDocument();
		const viewport = screen.locator.element().querySelector<HTMLElement>("[tabindex]")!;
		await expect.element(viewport).toHaveAttribute("tabindex", "0");
	});
});

describe("ScrollArea axe", () => {
	it.each([
		["overflowing both ways", {}],
		["without overflow", { overflow: false }],
	])("has no violations %s", async (_name, props) => {
		const screen = await render(ScrollAreaPage, props);
		await expect.element(screen.getByText("A long list of release notes.")).toBeInTheDocument();
		// Let the scrollbars measure the overflow.
		await nextFrames(2);
		await expectNoAxeViolations();
	});
});

/** Waits `count` animation frames, for what the parts measure once layout is known. */
async function nextFrames(count: number): Promise<void> {
	for (let frame = 0; frame < count; frame += 1) {
		await nextFrame();
	}
}
