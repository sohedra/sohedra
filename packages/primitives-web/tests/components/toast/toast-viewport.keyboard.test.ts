// Toast.Viewport's F6 and Shift+Tab: F6 enters the viewport and, pressed again, returns focus to
// where it was; one press reaches one viewport; a key the viewport can't act on stays the browser's.
// In "timers", time is fake and keys are dispatched, as a real input advances fake time.
import { beforeEach, describe, expect, it, onTestFinished } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { Toast } from "#lib/components/toast/index.js";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { fakeHover, fakeLeave } from "../../kit/kit-hover.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";
import ToastDemo from "./fixtures/toast-demo.svelte";
import ToastOrigin from "./fixtures/toast-origin.svelte";
import ToastTwoViewports from "./fixtures/toast-two-viewports.svelte";

/** The page button named `name`. */
function button(name: string): HTMLButtonElement {
	const element = page.getByRole("button", { name }).element();
	if (!(element instanceof HTMLButtonElement)) {
		throw new Error(`Expected a button named ${name}.`);
	}
	return element;
}

/** Adds a toast with the demo's add button, focused as a click focuses it in every engine. */
async function addFromDemo(): Promise<HTMLButtonElement> {
	const add = button("add");
	await userEvent.click(add);
	// WebKit doesn't focus a clicked button; the focus a click gives elsewhere is set here.
	add.focus();
	return add;
}

type ToastManager = ReturnType<typeof Toast.createToastManager>;

/** Two providers, each with a toast, the first added (and its F6 listener bound) first. */
async function renderTwoViewports(
	options: {
		firstViewportProps?: (firstManager: ToastManager) => Partial<Toast.Viewport.Props>;
		originAfter?: boolean;
	} = {},
): Promise<void> {
	const firstManager = Toast.createToastManager();
	const secondManager = Toast.createToastManager();
	await render(ToastTwoViewports, {
		firstManager,
		secondManager,
		firstViewportProps: options.firstViewportProps?.(firstManager),
		originAfter: options.originAfter,
	});
	firstManager.add({ title: "first" });
	await settle();
	secondManager.add({ title: "second" });
	await settle();
}

describe("<Toast.Viewport />", () => {
	describe("F6 pressed inside the viewport", () => {
		it("returns focus to the element focused before F6 entered the viewport", async () => {
			await render(ToastDemo, {});
			const add = await addFromDemo();

			await userEvent.keyboard("{F6}");
			await userEvent.tab();
			await expect.element(page.getByTestId("root")).toHaveFocus();

			await userEvent.keyboard("{F6}");

			await expect.element(add).toHaveFocus();
		});

		it("returns focus to the body when nothing had focus before F6", async () => {
			const manager = Toast.createToastManager();
			await render(ToastOrigin, { toastManager: manager });
			manager.add({ title: "title" });
			await settle();
			expect(document.activeElement).toBe(document.body);

			await userEvent.keyboard("{F6}");
			await userEvent.tab();
			await expect.element(page.getByTestId("root")).toHaveFocus();

			await userEvent.keyboard("{F6}");

			await expect.poll(() => document.activeElement).toBe(document.body);
		});

		it("doesn't return focus on an F6 press the app prevented", async () => {
			const manager = Toast.createToastManager();
			await render(ToastOrigin, {
				toastManager: manager,
				viewportProps: { onkeydown: (event) => event.preventDefault() },
			});
			manager.add({ title: "title" });
			await settle();
			button("origin").focus();
			const viewport = page.getByTestId("viewport");

			await userEvent.keyboard("{F6}");
			await expect.element(viewport).toHaveFocus();

			await userEvent.keyboard("{F6}");

			await expect.element(viewport).toHaveFocus();
		});

		it("leaves F6 to the browser when the viewport was entered without F6", async () => {
			await render(ToastDemo, {});
			await addFromDemo();
			const root = page.getByTestId("root").element();
			root.focus();

			expect(dispatch(root, "keydown", { key: "F6" })).toBe(true);
			expect(root).toHaveFocus();
		});

		it("leaves F6 to the browser when the viewport was entered without F6 after an F6 visit", async () => {
			await render(ToastDemo, {});
			const add = await addFromDemo();

			await userEvent.keyboard("{F6}");
			await expect.element(page.getByTestId("viewport")).toHaveFocus();
			await userEvent.tab({ shift: true });
			await expect.element(add).toHaveFocus();

			const root = page.getByTestId("root").element();
			root.focus();

			expect(dispatch(root, "keydown", { key: "F6" })).toBe(true);
			expect(root).toHaveFocus();
		});

		it("leaves F6 to the browser when the element focused before F6 was removed", async () => {
			const manager = Toast.createToastManager();
			await render(ToastDemo, { toastManager: manager });
			manager.add({ title: "title" });
			await settle();
			const origin = document.createElement("button");
			document.body.append(origin);
			onTestFinished(() => origin.remove());
			origin.focus();

			await userEvent.keyboard("{F6}");
			const viewport = page.getByTestId("viewport").element();
			await expect.element(viewport).toHaveFocus();
			origin.remove();

			expect(dispatch(viewport, "keydown", { key: "F6" })).toBe(true);
			expect(viewport).toHaveFocus();
		});

		it.each([
			{
				name: "hidden",
				disable: (element: HTMLButtonElement) => {
					element.hidden = true;
				},
			},
			{
				name: "disabled",
				disable: (element: HTMLButtonElement) => {
					element.disabled = true;
				},
			},
			{
				name: "inert",
				disable: (element: HTMLButtonElement) => {
					element.inert = true;
				},
			},
		])(
			"leaves F6 to the browser when the element focused before F6 becomes $name",
			async ({ disable }) => {
				const manager = Toast.createToastManager();
				await render(ToastOrigin, { toastManager: manager });
				manager.add({ title: "title" });
				await settle();
				const origin = button("origin");
				origin.focus();

				await userEvent.keyboard("{F6}");
				const viewport = page.getByTestId("viewport").element();
				await expect.element(viewport).toHaveFocus();
				disable(origin);

				expect(dispatch(viewport, "keydown", { key: "F6" })).toBe(true);
			},
		);
	});

	describe("F6 while the viewport is empty", () => {
		it("leaves F6 to the browser", async () => {
			await render(ToastOrigin, { toastManager: Toast.createToastManager() });
			const origin = button("origin");
			origin.focus();

			expect(dispatch(origin, "keydown", { key: "F6" })).toBe(true);
			expect(origin).toHaveFocus();
		});
	});

	describe("F6 with two providers", () => {
		it("keeps focus where the first viewport's focus handler moves it, and returns it on Shift+Tab", async () => {
			await renderTwoViewports({
				firstViewportProps: () => ({
					onfocusin: (event) => {
						if (event.target === event.currentTarget) {
							event.currentTarget.querySelector<HTMLElement>('[data-testid="root"]')?.focus();
						}
					},
				}),
			});
			const origin = button("origin");
			origin.focus();

			await userEvent.keyboard("{F6}");
			await expect.element(page.getByTestId("first-viewport").getByTestId("root")).toHaveFocus();

			await userEvent.tab({ shift: true });

			await expect.element(origin).toHaveFocus();
		});

		it("returns focus to the F6 origin when focusing the first viewport closes its last toast", async () => {
			await renderTwoViewports({
				firstViewportProps: (firstManager) => ({ onfocusin: () => firstManager.close() }),
			});
			const origin = button("origin");
			origin.focus();

			await userEvent.keyboard("{F6}");

			await expect.element(origin).toHaveFocus();
		});

		it.each([
			{ name: "with an F6 origin", enterWithF6: true },
			{ name: "without an F6 origin", enterWithF6: false },
		])(
			"handles F6 in the focused viewport $name before the other provider",
			async ({ enterWithF6 }) => {
				await renderTwoViewports();
				const origin = button("origin");
				origin.focus();
				const firstViewport = page.getByTestId("first-viewport").element();

				if (enterWithF6) {
					await userEvent.keyboard("{F6}");
				} else {
					firstViewport.focus();
				}
				await expect.element(firstViewport).toHaveFocus();

				expect(dispatch(firstViewport, "keydown", { key: "F6" })).toBe(!enterWithF6);
				expect(enterWithF6 ? origin : firstViewport).toHaveFocus();
			},
		);

		it.each([
			{ name: "F6", exit: () => userEvent.keyboard("{F6}") },
			{ name: "Shift+Tab", exit: () => userEvent.tab({ shift: true }) },
		])("returns focus to the page on $name after F6", async ({ exit }) => {
			await renderTwoViewports({ originAfter: true });
			const origin = button("origin");
			origin.focus();

			await userEvent.keyboard("{F6}");
			const viewports = [
				page.getByTestId("first-viewport").element(),
				page.getByTestId("second-viewport").element(),
			];
			await expect
				.poll(() => viewports.some((viewport) => viewport === document.activeElement))
				.toBe(true);

			await exit();

			await expect.element(origin).toHaveFocus();
		});
	});

	describe("Shift+Tab on the viewport", () => {
		it("leaves Shift+Tab to the browser on a viewport focused without F6 after an F6 visit", async () => {
			await render(ToastDemo, {});
			const add = await addFromDemo();

			await userEvent.keyboard("{F6}");
			await userEvent.tab({ shift: true });
			await expect.element(add).toHaveFocus();

			const viewport = page.getByTestId("viewport").element();
			viewport.focus();

			expect(dispatch(viewport, "keydown", { key: "Tab", shiftKey: true })).toBe(true);
		});
	});

	describe("timers", () => {
		// A real key press makes the keyboard the last input, so programmatic focus shows
		// `:focus-visible` as the F6 these cases stand for would. Not a modifier: WebKit ignores those.
		beforeEach(async () => {
			await userEvent.keyboard("{Escape}");
		});

		useFakeTime();

		it("runs the timers when the viewport's focus handler moves focus back out", async () => {
			const manager = Toast.createToastManager();
			await render(ToastOrigin, {
				toastManager: manager,
				viewportProps: { onfocusin: () => button("origin").focus() },
			});
			manager.add({ title: "title" });
			await settle();
			const origin = button("origin");
			origin.focus();

			dispatch(origin, "keydown", { key: "F6" });

			expect(origin).toHaveFocus();
			expect(page.getByTestId("viewport").element()).not.toHaveAttribute("data-expanded");
			await rest(5001);
			expect(page.getByTestId("root").query()).toBeNull();
		});

		it("runs a new toast's timer after the viewport's focus handler closed the last toast", async () => {
			const manager = Toast.createToastManager();
			await render(ToastOrigin, {
				toastManager: manager,
				viewportProps: { onfocusin: () => manager.close() },
			});
			manager.add({ title: "first" });
			await settle();
			const origin = button("origin");
			origin.focus();

			dispatch(origin, "keydown", { key: "F6" });
			await rest(100);
			expect(origin).toHaveFocus();
			expect(page.getByTestId("root").query()).toBeNull();

			manager.add({ title: "second" });
			await settle();
			const viewport = page.getByTestId("viewport").element();
			expect(viewport).not.toHaveAttribute("data-expanded");
			fakeHover(viewport);
			expect(viewport).toHaveAttribute("data-expanded");
			await rest(5001);
			expect(page.getByTestId("root").query()).not.toBeNull();

			fakeLeave(viewport);
			await rest(5001);
			expect(page.getByTestId("root").query()).toBeNull();
		});

		it("keeps the timers paused on F6 after the outer focus guard returned focus to the page", async () => {
			const manager = Toast.createToastManager();
			await render(ToastOrigin, { toastManager: manager });
			manager.add({ title: "title" });
			await settle();
			const origin = button("origin");
			const viewport = page.getByTestId("viewport").element();
			origin.focus();
			dispatch(origin, "keydown", { key: "F6" });
			expect(viewport).toHaveFocus();

			// Leaving without the keyboard keeps the guards, so Tab from the page reaches the outer
			// guard, which returns focus to the F6 origin.
			origin.focus();
			await settle();
			document.querySelector<HTMLElement>("[data-sohedra-focus-guard]")?.focus();
			await settle();
			expect(origin).toHaveFocus();

			dispatch(origin, "keydown", { key: "F6" });
			expect(viewport).toHaveFocus();
			expect(viewport).toHaveAttribute("data-expanded");

			await rest(5001);
			expect(page.getByTestId("root").query()).not.toBeNull();
		});

		it("resumes the timers after Tab passes the last toast while the F6 origin is disabled", async () => {
			const manager = Toast.createToastManager();
			await render(ToastOrigin, { toastManager: manager, other: true });
			manager.add({ title: "title" });
			await settle();
			const origin = button("origin");
			const viewport = page.getByTestId("viewport").element();
			origin.focus();
			dispatch(origin, "keydown", { key: "F6" });
			expect(viewport).toHaveAttribute("data-expanded");

			page.getByTestId("root").element().focus();
			origin.disabled = true;
			// Tab past the last toast lands on the trailing guard, which can't return focus.
			const guards = viewport.querySelectorAll<HTMLElement>("[data-sohedra-focus-guard]");
			guards[guards.length - 1]?.focus();
			await settle();

			button("other").focus();
			await settle();
			expect(viewport).not.toHaveAttribute("data-expanded");

			await rest(5001);
			expect(page.getByTestId("root").query()).toBeNull();
		});
	});
});
