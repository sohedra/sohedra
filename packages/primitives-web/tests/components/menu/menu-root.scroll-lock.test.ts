// Menu.Root scroll lock: should render an internal backdrop when; should not render an internal
// backdrop when; should not apply scroll lock when opened via touch; should apply scroll lock when
// opened via mouse; should apply scroll lock when a touch-opened popup covers the viewport width…

import { createRawSnippet } from "svelte";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import MenuRootBScrollLock from "./fixtures/menu-root-b-scroll-lock.svelte";
import MenuRootBTestMenu from "./fixtures/menu-root-b-test-menu.svelte";

const CLOSED_PORTALS = [
	{ name: "unmounted while closed", keepMounted: false },
	{ name: "kept mounted while closed", keepMounted: true },
];

function isScrollLocked(doc: Document = document) {
	return (
		doc.documentElement.style.overflow === "hidden" ||
		doc.documentElement.hasAttribute("data-sohedra-scroll-locked") ||
		doc.body.style.overflow === "hidden"
	);
}

/** Lets the scroll lock, applied a timeout after the menu opens, land before the next assertion. */
async function drainTimeout() {
	await new Promise((resolve) => setTimeout(resolve, 0));
	await settle();
}

/** Static JSX siblings of MenuRootBTestMenu. */
function html(markup: string) {
	return createRawSnippet(() => ({ render: () => markup }));
}

describe("Menu.Root", () => {
	beforeEach(async () => {
		await userEvent.unhover(document.body);
	});

	describe.each([
		{ name: "contained triggers", variant: "contained" as const },
		{ name: "detached triggers", variant: "detached" as const },
	])("when using $name", ({ variant }) => {
		describe("prop: modal", () => {
			it("should render an internal backdrop when `true`", async () => {
				await render(MenuRootBTestMenu, {
					variant,
					rootProps: { modal: true },
					after: html("<button>Outside</button>"),
				});

				const trigger = page.getByRole("button", { name: "Toggle" }).element();

				await userEvent.click(trigger);

				await vi.waitFor(() => {
					expect(page.getByRole("menu").query()).not.toBe(null);
				});

				const positioner = page.getByTestId("menu-positioner").element();

				expect(positioner.previousElementSibling).toHaveAttribute("role", "presentation");
			});

			it("should not render an internal backdrop when `false`", async () => {
				await render(MenuRootBTestMenu, {
					variant,
					rootProps: { modal: false },
					after: html("<button>Outside</button>"),
				});

				const trigger = page.getByRole("button", { name: "Toggle" }).element();

				await userEvent.click(trigger);

				await vi.waitFor(() => {
					expect(page.getByRole("menu").query()).not.toBe(null);
				});

				const positioner = page.getByTestId("menu-positioner").element();

				expect(positioner.previousElementSibling).toBe(null);
			});
		});

		describe("scroll locking", () => {
			describe("interaction type tracking (openMethod)", () => {
				it("should not apply scroll lock when opened via touch", async () => {
					await render(MenuRootBTestMenu, {
						variant,
						rootProps: { modal: true },
					});

					const trigger = page.getByRole("button", { name: "Toggle" }).element();

					dispatch(trigger, "pointerdown", { pointerType: "touch" });
					dispatch(trigger, "mousedown");

					const menu = await vi.waitFor(() => page.getByRole("menu").element());
					await drainTimeout();

					const doc = menu.ownerDocument;

					expect(isScrollLocked(doc)).toBe(false);
				});

				it("should apply scroll lock when opened via mouse", async () => {
					await render(MenuRootBTestMenu, {
						variant,
						rootProps: { modal: true },
					});

					const trigger = page.getByRole("button", { name: "Toggle" }).element();
					const doc = trigger.ownerDocument;

					await userEvent.click(trigger);
					await vi.waitFor(() => page.getByRole("menu").element());
					await drainTimeout();

					expect(isScrollLocked(doc)).toBe(true);
				});
			});

			describe("touch scroll lock", () => {
				it.each(CLOSED_PORTALS)(
					"should apply scroll lock when a touch-opened popup $name covers the viewport width",
					async ({ keepMounted }) => {
						await render(MenuRootBScrollLock, {
							width: "calc(100vw - 10px)",
							keepMounted,
						});

						const trigger = page.getByRole("button", { name: "Open" }).element();

						dispatch(trigger, "pointerdown", { pointerType: "touch" });
						dispatch(trigger, "mousedown");

						const menu = await vi.waitFor(() => page.getByRole("menu").element());
						const doc = menu.ownerDocument;

						await vi.waitFor(() => {
							expect(isScrollLocked(doc)).toBe(true);
						});
					},
				);

				it.each(CLOSED_PORTALS)(
					"should not apply scroll lock when a touch-opened popup $name is narrower than the viewport",
					async ({ keepMounted }) => {
						await render(MenuRootBScrollLock, { width: "240px", keepMounted });

						const trigger = page.getByRole("button", { name: "Open" }).element();

						dispatch(trigger, "pointerdown", { pointerType: "touch" });
						dispatch(trigger, "mousedown");

						const menu = await vi.waitFor(() => page.getByRole("menu").element());
						const doc = menu.ownerDocument;

						await new Promise<void>((resolve) => {
							requestAnimationFrame(() => resolve());
						});
						await settle();

						expect(isScrollLocked(doc)).toBe(false);
					},
				);
			});
		});
	});
});
