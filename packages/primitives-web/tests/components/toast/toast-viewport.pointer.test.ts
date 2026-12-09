// Toast.Viewport and a real pointer: the stack collapses once the pointer leaves after the toast
// under it closed, focus a press moved into a toast returns where it was when that toast closes, and
// a press or a window refocus keeps a hovered stack paused. Time is fake in "timers".
import { describe, expect, it, onTestFinished } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { Toast } from "#lib/components/toast/index.js";

import { settle } from "../../kit/kit-frames.js";
import { away } from "../../kit/kit-hover.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";
import ToastDemo from "./fixtures/toast-demo.svelte";
import ToastHoverClose from "./fixtures/toast-hover-close.svelte";
import ToastOrigin from "./fixtures/toast-origin.svelte";

/** A real press on `element`; the pointer leaves the page's toasts when the test ends. */
async function press(element: Element): Promise<void> {
	onTestFinished(away);
	await userEvent.click(element);
}

/** Adds a toast with the demo's add button, focused as a click focuses it in every engine. */
async function pressAdd() {
	const add = page.getByRole("button", { name: "add" }).element();
	await press(add);
	// WebKit doesn't focus a clicked button; the focus a click gives elsewhere is set here.
	add.focus();
	return add;
}

/** The close button of the `index`th toast, newest first (hidden from assistive technology). */
function closeButton(index = 0) {
	return page
		.getByRole("button", { name: "close-press", includeHidden: true })
		.nth(index)
		.element();
}

describe("Toast.Viewport pointer leave", () => {
	it("collapses when closing the hovered toast moves the stack out from under the pointer", async () => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
		await render(ToastHoverClose);
		const viewport = page.getByTestId("viewport");
		await expect.element(page.getByTestId("close-Second")).toBeVisible();

		await userEvent.hover(page.getByTestId("close-Second"));
		await expect.element(viewport).toHaveAttribute("data-expanded");

		await userEvent.click(page.getByTestId("close-Second"));
		await settle();

		await expect.poll(() => page.getByTestId("root-Second").query()).toBeNull();
		await expect.element(viewport).not.toHaveAttribute("data-expanded");
		await expect.element(page.getByTestId("root-First")).not.toHaveAttribute("data-expanded");
	});

	it("collapses when the pointer moves away after the hovered toast was closed", async () => {
		await render(ToastDemo, {});
		const add = await pressAdd();
		await press(add);
		const viewport = page.getByTestId("viewport");
		const hovered = page.getByTestId("root").first().element();

		await userEvent.hover(hovered);
		await expect.element(viewport).toHaveAttribute("data-expanded");

		await press(closeButton(0));
		await expect.poll(() => page.getByTestId("root").elements().length).toBe(1);

		await userEvent.hover(add);
		await expect.element(viewport).not.toHaveAttribute("data-expanded");
	});
});

describe("Toast.Viewport closing with the pointer", () => {
	it("returns focus to the element focused before the press", async () => {
		await render(ToastDemo, {});
		const add = await pressAdd();

		await press(closeButton());

		await expect.poll(() => page.getByTestId("root").query()).toBeNull();
		await expect.element(add).toHaveFocus();
	});

	it("returns focus to the element focused before the press after every close", async () => {
		await render(ToastDemo, {});
		const add = await pressAdd();
		await press(add);
		await press(add);
		add.focus();
		await expect.poll(() => page.getByTestId("root").elements().length).toBe(3);

		for (let remaining = 2; remaining >= 0; remaining -= 1) {
			await press(closeButton());
			await expect.poll(() => page.getByTestId("root").elements().length).toBe(remaining);
			await expect.element(add).toHaveFocus();
		}
	});

	it("returns focus to the element focused before the toast was first pressed", async () => {
		await render(ToastDemo, {});
		const add = await pressAdd();

		// Pressing the toast's text moves focus into the toast; its close button is pressed next.
		await press(page.getByTestId("title").element());
		await expect.element(page.getByTestId("root")).toHaveFocus();
		// Remembering the press's origin doesn't render the F6 focus guards.
		expect(document.querySelectorAll("[data-sohedra-focus-guard]")).toHaveLength(0);

		await press(closeButton());

		await expect.element(add).toHaveFocus();
	});

	it("keeps focus in a pressed toast while another toast closes", async () => {
		const manager = Toast.createToastManager();
		await render(ToastOrigin, { toastManager: manager, timeout: 0, list: "ids" });
		manager.add({ id: "a", title: "a" });
		manager.add({ id: "b", title: "b" });
		await settle();
		const origin = page.getByRole("button", { name: "origin" }).element();
		await press(origin);
		origin.focus();

		await press(page.getByTestId("a-title").element());
		await expect.element(page.getByTestId("a")).toHaveFocus();

		manager.close("b");
		await expect.element(page.getByTestId("b")).not.toBeInTheDocument();
		await expect.element(page.getByTestId("a")).toHaveFocus();

		manager.close("a");
		await expect.element(origin).toHaveFocus();
	});

	it("returns focus to the element focused before the press when every toast closes", async () => {
		const manager = Toast.createToastManager();
		await render(ToastOrigin, { toastManager: manager, timeout: 0, list: "ids" });
		manager.add({ id: "a", title: "a" });
		manager.add({ id: "b", title: "b" });
		await settle();
		const origin = page.getByRole("button", { name: "origin" }).element();
		await press(origin);
		origin.focus();

		await press(page.getByTestId("a-title").element());
		await expect.element(page.getByTestId("a")).toHaveFocus();

		manager.close();
		await expect.element(origin).toHaveFocus();
	});

	it("returns focus to the F6 origin when a toast reached with F6 is closed with the pointer", async () => {
		await render(ToastDemo, {});
		const add = await pressAdd();

		await userEvent.keyboard("{F6}{Tab}");
		await expect.element(page.getByTestId("root")).toHaveFocus();

		await press(closeButton());

		await expect.element(add).toHaveFocus();
	});
});

describe("Toast.Viewport timers", () => {
	useFakeTime();

	it("keeps the timers paused when a hovered toast is pressed while nothing had focus", async () => {
		const manager = Toast.createToastManager();
		await render(ToastOrigin, { toastManager: manager, timeout: 300, list: "ids" });
		manager.add({ id: "toast", title: "title" });
		await settle();
		expect(document.activeElement).toBe(document.body);

		await press(page.getByTestId("toast-title").element());
		expect(page.getByTestId("toast").element()).toHaveFocus();

		await rest(600);
		expect(page.getByTestId("toast").query()).not.toBeNull();
	});

	it("keeps the timers paused when the window regains focus while a toast is hovered", async () => {
		const manager = Toast.createToastManager();
		await render(ToastOrigin, { toastManager: manager, timeout: 300, list: "ids" });
		manager.add({ id: "toast", title: "title" });
		await settle();
		onTestFinished(away);
		await userEvent.hover(page.getByTestId("toast"));
		expect(page.getByTestId("viewport").element()).toHaveAttribute("data-expanded");

		// Focusing an element in the parent frame blurs this window for real; placed off screen, it
		// leaves the pointer over the toast.
		const parentInput = window.parent.document.createElement("input");
		parentInput.style.position = "fixed";
		parentInput.style.left = "-1000px";
		window.parent.document.body.append(parentInput);
		onTestFinished(() => parentInput.remove());
		parentInput.focus();
		await expect.poll(() => document.hasFocus()).toBe(false);

		window.focus();
		await expect.poll(() => document.hasFocus()).toBe(true);

		await rest(600);
		expect(page.getByTestId("toast").query()).not.toBeNull();
	});
});
