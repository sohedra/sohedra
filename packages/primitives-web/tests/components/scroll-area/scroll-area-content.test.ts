// ScrollArea.Content: where it may be placed, how it measures the content when it resizes, a render
// snippet that doesn't forward its ref, and, in WebKit, the viewport's overflow variables kept out
// of its subtree.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, server } from "vitest/browser";

import { renderOnServer, serverHtmlOnPage } from "../../kit/kit-server.js";
import ScrollAreaContentOutsideViewport from "./fixtures/scroll-area-content-outside-viewport.svelte";
import ScrollAreaContentVariables from "./fixtures/scroll-area-content-variables.svelte";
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

	// WebKit can't register the variables as non-inheriting, so the Content stops their inheritance
	// there: each scroll would restyle every element in the area otherwise.
	describe("overflow CSS variables in WebKit", () => {
		const OVERFLOW_Y_START = "--scroll-area-overflow-y-start";
		const webkitOnly = server.browser !== "webkit";

		/** Scrolls the viewport to `scrollTop` and waits for it to write the variable. */
		async function scrollTo(scrollTop: number) {
			const viewport = page.getByTestId("viewport").element();
			viewport.scrollTop = scrollTop;
			await expect
				.poll(() => viewport.style.getPropertyValue(OVERFLOW_Y_START))
				.toBe(`${scrollTop}px`);
		}

		function overflowYStart(testId: string) {
			return getComputedStyle(page.getByTestId(testId).element()).getPropertyValue(
				OVERFLOW_Y_START,
			);
		}

		it.skipIf(webkitOnly)("keeps the viewport's variables out of the content subtree", async () => {
			await render(ScrollAreaContentVariables);
			await scrollTo(50);

			// They still inherit outside the Content.
			expect(overflowYStart("sibling")).toBe("50px");
			expect(overflowYStart("descendant")).toBe("");
		});

		it.skipIf(webkitOnly)("lets a stylesheet opt the content back in", async () => {
			await render(ScrollAreaContentVariables, { contentClass: "opt-in" });
			await scrollTo(50);

			expect(overflowYStart("descendant")).toBe("50px");
		});

		it.skipIf(webkitOnly)("follows an inline opt-in as it is added and removed", async () => {
			const screen = await render(ScrollAreaContentVariables);
			await scrollTo(50);

			expect(overflowYStart("descendant")).toBe("");

			await screen.rerender({ contentStyle: `${OVERFLOW_Y_START}: inherit` });
			await expect.poll(() => overflowYStart("descendant")).toBe("50px");

			await screen.rerender({ contentStyle: undefined });
			await scrollTo(75);

			expect(overflowYStart("sibling")).toBe("75px");
			expect(overflowYStart("descendant")).toBe("");
		});

		it.skipIf(webkitOnly)("keeps the reset when the rendered element changes", async () => {
			const screen = await render(ScrollAreaContentVariables);
			await scrollTo(50);

			expect(overflowYStart("descendant")).toBe("");

			await screen.rerender({ section: true });
			await scrollTo(75);

			expect(page.getByTestId("descendant").element().parentElement?.tagName).toBe("SECTION");
			expect(overflowYStart("sibling")).toBe("75px");
			expect(overflowYStart("descendant")).toBe("");
		});

		it.skipIf(webkitOnly)(
			"keeps a mask fade's var() fallbacks in nested viewports before hydration",
			async () => {
				// Server HTML that is not hydrated: no viewport has written its variables.
				const container = serverHtmlOnPage(
					await renderOnServer(
						new URL("./fixtures/scroll-area-nested-mask.svelte", import.meta.url),
					),
				);
				const endFadeOnly =
					"linear-gradient(rgba(0, 0, 0, 0) 0px, rgb(0, 0, 0) 0px, " +
					"rgb(0, 0, 0) calc(100% - 40px), rgba(0, 0, 0, 0) 100%)";

				for (const testId of ["outer", "inner"]) {
					const viewport = container.querySelector(`[data-testid="${testId}"]`);
					expect(viewport).not.toBe(null);
					expect(viewport && getComputedStyle(viewport).maskImage).toBe(endFadeOnly);
				}
			},
		);
	});
});
