// ScrollArea.Content: where it may be placed, how it measures the content when it resizes, and a
// render snippet that doesn't forward its ref.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";

import ScrollAreaContentOutsideViewport from "./fixtures/scroll-area-content-outside-viewport.svelte";
import ScrollAreaContentWithoutRef from "./fixtures/scroll-area-content-without-ref.svelte";
import ScrollAreaDemo from "./fixtures/scroll-area-demo.svelte";

describe("ScrollArea.Content", () => {
	it("throws a descriptive error when rendered outside <ScrollArea.Viewport>", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(ScrollAreaContentOutsideViewport)).rejects.toThrow(
				"Sohedra: <ScrollArea.Content> must be placed within <ScrollArea.Viewport>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it("recomputes overflow when observed content resizes", async () => {
		const areaProps = (contentHeight: number) => ({
			rootProps: { "data-testid": "root", style: "width: 100px; height: 100px" },
			contentProps: { "data-testid": "content", style: `height: ${contentHeight}px` },
		});

		const screen = await render(ScrollAreaDemo, areaProps(50));
		const root = screen.getByTestId("root");

		await expect.element(root).not.toHaveAttribute("data-has-overflow-y");

		await screen.rerender(areaProps(1000));

		await expect.element(root).toHaveAttribute("data-has-overflow-y");
	});

	it("supports a custom content renderer that does not forward its ref", async () => {
		const screen = await render(ScrollAreaContentWithoutRef);

		await expect.element(screen.getByTestId("content")).toBeInTheDocument();
	});
});
