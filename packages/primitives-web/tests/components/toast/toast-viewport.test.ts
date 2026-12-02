// Toast.Viewport: the frontmost height variable, the listeners it binds in another document,
// and the error outside a Toast.Provider.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { Toast } from "#lib/components/toast/index.js";

import { settle } from "../../kit/kit-frames.js";
import ToastAlternateDocument from "./fixtures/toast-alternate-document.svelte";
import ToastDemo from "./fixtures/toast-demo.svelte";

describe("<Toast.Viewport />", () => {
	it("sets the measured frontmost toast height CSS variable", async () => {
		await render(ToastDemo, {});

		await userEvent.click(page.getByRole("button", { name: "add" }).element());

		await vi.waitFor(() =>
			expect(
				page.getByTestId("viewport").element().style.getPropertyValue("--toast-frontmost-height"),
			).not.toBe(""),
		);
	});

	it("rebinds owner-document listeners once across empty store cycles", async () => {
		const iframe = document.createElement("iframe");
		document.body.appendChild(iframe);
		const iframeWindow = iframe.contentWindow;
		const iframeDocument = iframe.contentDocument;
		if (!iframeWindow || !iframeDocument) {
			throw new Error("Expected iframe window and document.");
		}
		const iframeGlobal = iframeWindow as Window & typeof globalThis;

		const portalContainer = iframeDocument.createElement("div");
		iframeDocument.body.appendChild(portalContainer);
		const addWindowListener = vi.spyOn(iframeWindow, "addEventListener");
		const removeWindowListener = vi.spyOn(iframeWindow, "removeEventListener");
		const addDocumentListener = vi.spyOn(iframeDocument, "addEventListener");
		const removeDocumentListener = vi.spyOn(iframeDocument, "removeEventListener");

		try {
			await render(ToastAlternateDocument, { portalContainer });

			const add = page.getByRole("button", { name: "add alternate toast" }).element();
			const close = page.getByRole("button", { name: "close alternate toast" }).element();

			await userEvent.click(add);
			await vi.waitFor(() =>
				expect(iframeDocument.querySelector('[data-testid="root"]')).not.toBe(null),
			);

			expect(addWindowListener.mock.calls.filter(([type]) => type === "keydown")).toHaveLength(1);
			expect(addWindowListener.mock.calls.filter(([type]) => type === "blur")).toHaveLength(1);
			expect(addWindowListener.mock.calls.filter(([type]) => type === "focus")).toHaveLength(1);
			expect(
				addDocumentListener.mock.calls.filter(([type]) => type === "pointerdown"),
			).toHaveLength(1);

			iframeWindow.dispatchEvent(new iframeGlobal.KeyboardEvent("keydown", { key: "F6" }));

			await settle();
			expect(iframeDocument.activeElement).toBe(
				iframeDocument.querySelector('[data-testid="alternate-viewport"]'),
			);

			await userEvent.click(close);
			await vi.waitFor(() =>
				expect(iframeDocument.querySelector('[data-testid="root"]')).toBe(null),
			);
			expect(removeWindowListener.mock.calls.filter(([type]) => type === "keydown")).toHaveLength(
				1,
			);
			expect(removeWindowListener.mock.calls.filter(([type]) => type === "blur")).toHaveLength(1);
			expect(removeWindowListener.mock.calls.filter(([type]) => type === "focus")).toHaveLength(1);
			expect(
				removeDocumentListener.mock.calls.filter(([type]) => type === "pointerdown"),
			).toHaveLength(1);

			await userEvent.click(add);
			await vi.waitFor(() =>
				expect(iframeDocument.querySelector('[data-testid="root"]')).not.toBe(null),
			);
			expect(addWindowListener.mock.calls.filter(([type]) => type === "keydown")).toHaveLength(2);
			expect(addWindowListener.mock.calls.filter(([type]) => type === "blur")).toHaveLength(2);
			expect(addWindowListener.mock.calls.filter(([type]) => type === "focus")).toHaveLength(2);
			expect(
				addDocumentListener.mock.calls.filter(([type]) => type === "pointerdown"),
			).toHaveLength(2);
		} finally {
			addWindowListener.mockRestore();
			removeWindowListener.mockRestore();
			addDocumentListener.mockRestore();
			removeDocumentListener.mockRestore();
			iframe.remove();
		}
	});

	it("throws a descriptive error when rendered outside <Toast.Provider>", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(Toast.Viewport, {})).rejects.toThrow(
				"Sohedra: <Toast.Viewport> must be placed within <Toast.Provider>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});
});
