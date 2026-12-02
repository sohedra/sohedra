// Toast.Positioner: an anchored toast against its anchor, the fallback to the viewport, props the
// toast carries against props on the element, the stack index while a toast leaves, and the error
// outside a Toast.Provider.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { Toast } from "#lib/components/toast/index.js";

import { settle } from "../../kit/kit-frames.js";
import { useFakeTime } from "../../kit/kit-time.js";
import ToastAnchoredApp from "./fixtures/toast-anchored-app.svelte";
import ToastAnchoredList from "./fixtures/toast-anchored-list.svelte";
import ToastListApp from "./fixtures/toast-list-app.svelte";
import ToastWithProvider from "./fixtures/toast-with-provider.svelte";

const toast: Toast.Root.ToastObject = {
	id: "test",
	title: "Toast title",
};

describe("Toast.Positioner", () => {
	it("positions an anchored toast against its anchor element", async () => {
		await render(ToastWithProvider, {
			app: ToastAnchoredApp,
			appProps: { id: "anchored", positionerProps: { side: "bottom", sideOffset: 8 } },
		});

		const anchor = page.getByRole("button", { name: "anchor" });
		await userEvent.click(anchor);

		const positioner = page.getByTestId("anchored");
		await expect.element(positioner).toHaveAttribute("data-side", "bottom");

		const anchorRect = anchor.element().getBoundingClientRect();
		await expect
			.poll(() => positioner.element().getBoundingClientRect().top)
			.toBeCloseTo(anchorRect.bottom + 8, 0);
	});

	it("falls back to the viewport when no anchor is provided", async () => {
		await render(ToastListApp, {
			list: ToastAnchoredList,
			options: { title: "title", id: "unanchored" },
		});

		await userEvent.click(page.getByRole("button", { name: "add" }));

		const positioner = page.getByTestId("unanchored");
		// An unanchored positioner still renders, with the defaults applied.
		await expect.element(positioner).toHaveAttribute("data-side", "top");
		await expect.element(positioner).toHaveAttribute("data-align", "center");
		await expect.element(positioner).toHaveTextContent("title");
	});

	it("lets positioner props override the ones carried on the toast", async () => {
		await render(ToastListApp, {
			list: ToastAnchoredList,
			listProps: { positionerProps: { "data-testid": "positioner", side: "left" } },
			options: { title: "title", positionerProps: { side: "bottom", align: "end" } },
		});

		await userEvent.click(page.getByRole("button", { name: "add" }));

		const positioner = page.getByTestId("positioner");
		await expect.element(positioner).toHaveAttribute("data-side", "left");
		// Props not set on the element still come from the toast.
		await expect.element(positioner).toHaveAttribute("data-align", "end");
	});

	describe("--toast-index", () => {
		useFakeTime();

		it("keeps the DOM index while a toast animates out", async () => {
			const manager = Toast.createToastManager();

			await render(ToastListApp, { list: ToastAnchoredList, toastManager: manager, timeout: 0 });

			manager.add({ id: "oldest", title: "oldest" });
			await settle();
			manager.add({ id: "newest", title: "newest" });
			await settle();

			const newest = page.getByTestId("newest").element();
			const oldest = page.getByTestId("oldest").element();

			expect(newest.style.getPropertyValue("--toast-index")).toBe("0");
			expect(oldest.style.getPropertyValue("--toast-index")).toBe("1");

			manager.close("newest");
			await settle();

			// The closing toast is excluded from the visible stack, but it must keep a
			// real index while it animates out rather than collapsing to `-1`.
			expect(newest.style.getPropertyValue("--toast-index")).toBe("0");
			expect(oldest.style.getPropertyValue("--toast-index")).toBe("0");
		});
	});

	it("throws a descriptive error when rendered outside <Toast.Provider>", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(Toast.Positioner as never, { toast })).rejects.toThrow(
				"Sohedra: <Toast.Positioner> must be placed within <Toast.Provider>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});
});
