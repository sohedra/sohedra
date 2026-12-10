// Hydration of the toast trees the server renders: a Provider, Portal and Viewport with no toasts,
// and a fixed toast. The server renders each when the test runs; a mismatch fails the test.
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";

import { Toast } from "#lib/components/toast/index.js";

import { renderOnServer, ssrHydration } from "../../kit/kit-server.js";
import ToastEmpty from "./fixtures/toast-empty.svelte";
import ToastStatic from "./fixtures/toast-static.svelte";

const EMPTY = new URL("./fixtures/toast-empty.svelte", import.meta.url);
const STATIC = new URL("./fixtures/toast-static.svelte", import.meta.url);

describe("Toast server rendering", () => {
	it("hydrates a Provider, Portal and Viewport with no toasts, then shows an added toast", async () => {
		const toastManager = Toast.createToastManager();
		const html = await renderOnServer(EMPTY);
		const { before, after } = ssrHydration(ToastEmpty, { toastManager }, html, () => {
			const viewport = page.getByTestId("viewport").element();
			expect(viewport.closest("[data-testid=portal]")?.parentElement).toBe(document.body);
			expect(page.getByTestId("root").query()).toBe(null);

			toastManager.add({ title: "title", description: "description" });
			flushSync();
			const root = page.getByTestId("root").element();
			expect(viewport.contains(root)).toBe(true);
			expect(page.getByTestId("title").element()).toHaveTextContent("title");
			expect(root).toHaveAttribute("aria-labelledby", page.getByTestId("title").element().id);
		});
		expect(before).toEqual([]);
		expect(after).toEqual([]);
	});

	it("hydrates a static toast without warnings and keeps its parts", async () => {
		const html = await renderOnServer(STATIC);
		const { before, after } = ssrHydration(ToastStatic, {}, html, (container) => {
			const root = container.querySelector<HTMLElement>("[data-testid=root]")!;
			const title = container.querySelector<HTMLElement>("[data-testid=title]")!;
			const description = container.querySelector<HTMLElement>("[data-testid=description]")!;
			expect(title).toHaveTextContent("Static title");
			expect(description).toHaveTextContent("Static description");
			expect(container.querySelector("[data-testid=action]")).toHaveTextContent("Undo");
			expect(root).toHaveAttribute("aria-labelledby", title.id);
			expect(root).toHaveAttribute("aria-describedby", description.id);
		});
		expect(before.map(({ tag }) => tag)).toEqual([
			"div",
			"div",
			"div",
			"h2",
			"p",
			"button",
			"button",
		]);
		expect(after).toEqual(before);
	});
});
