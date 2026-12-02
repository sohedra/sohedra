// How the root's horizontal overflow follows the text direction: the edges flip with a direction
// change, and a right-to-left area scrolls through negative offsets.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";

import { settle } from "../../kit/kit-frames.js";
import { scrollWithEvent } from "../../kit/kit-scroll.js";
import ScrollAreaDemo from "./fixtures/scroll-area-demo.svelte";

const VIEWPORT_SIZE = 200;
const SCROLLABLE_CONTENT_SIZE = 1000;

const size = (width: number, height = width) => `width: ${width}px; height: ${height}px`;
const AREA_STYLE = size(VIEWPORT_SIZE);

function getAttributeFlags(element: Element, names: string[]) {
	return Object.fromEntries(names.map((name) => [name, element.hasAttribute(name)]));
}

describe("ScrollArea.Root", () => {
	describe("overflow data attributes", () => {
		it("recomputes horizontal overflow edges when direction changes", async () => {
			const areaProps = (direction: "ltr" | "rtl") => ({
				direction,
				rootProps: { "data-testid": "root", style: `${AREA_STYLE}; direction: ${direction}` },
				contentStyle: size(SCROLLABLE_CONTENT_SIZE, VIEWPORT_SIZE),
				scrollbars: [{ orientation: "horizontal" } as const],
			});

			const screen = await render(ScrollAreaDemo, areaProps("ltr"));

			const root = screen.getByTestId("root");
			const viewport = screen.getByTestId("viewport").element() as HTMLElement;

			await expect.element(root).toHaveAttribute("data-has-overflow-x");

			const maxScrollLeft = viewport.scrollWidth - viewport.clientWidth;

			scrollWithEvent(viewport, { left: maxScrollLeft / 2 });

			const xEdges = ["data-overflow-x-start", "data-overflow-x-end"];

			await vi.waitFor(() => {
				expect(getAttributeFlags(root.element(), xEdges)).toEqual({
					"data-overflow-x-start": true,
					"data-overflow-x-end": true,
				});
			});

			await screen.rerender(areaProps("rtl"));

			viewport.scrollLeft = -maxScrollLeft;
			await settle();

			await vi.waitFor(() => {
				expect(getAttributeFlags(root.element(), xEdges)).toEqual({
					"data-overflow-x-start": true,
					"data-overflow-x-end": false,
				});
			});
		});

		it("correctly handles RTL", async () => {
			const screen = await render(ScrollAreaDemo, {
				direction: "rtl",
				rootProps: { "data-testid": "root", style: `${AREA_STYLE}; direction: rtl` },
				contentStyle: size(SCROLLABLE_CONTENT_SIZE, 200),
				scrollbars: [
					{ orientation: "horizontal", props: { "data-testid": "scrollbar-horizontal" } },
				],
			});

			const root = screen.getByTestId("root");
			const viewport = screen.getByTestId("viewport").element() as HTMLElement;

			const maxScrollLeft = viewport.scrollWidth - viewport.clientWidth;
			scrollWithEvent(viewport, { left: 0 });

			await expect.element(root).toHaveAttribute("data-has-overflow-x");
			await expect.element(root).not.toHaveAttribute("data-overflow-x-start");
			await expect.element(root).toHaveAttribute("data-overflow-x-end");

			scrollWithEvent(viewport, { left: -maxScrollLeft / 2 });

			await expect.element(root).toHaveAttribute("data-overflow-x-start");
			await expect.element(root).toHaveAttribute("data-overflow-x-end");

			scrollWithEvent(viewport, { left: -maxScrollLeft });

			await expect.element(root).toHaveAttribute("data-overflow-x-start");
			await expect.element(root).not.toHaveAttribute("data-overflow-x-end");
		});
	});
});
