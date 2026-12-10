// Menu.Root bindings: unmounts the menu when the

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { settle } from "../../kit/kit-frames.js";
import MenuRootBTestMenu from "./fixtures/menu-root-b-test-menu.svelte";

/**
 * React Testing Library's `asyncWrapper` ends every `findBy*` with a `setTimeout(0)`, which lets
 * the scroll lock (applied a timeout after the menu opens) land before the next assertion.
 */

describe("Menu.Root", () => {
	beforeEach(async () => {
		await userEvent.unhover(document.body);
	});

	describe.each([
		{ name: "contained triggers", variant: "contained" as const },
		{ name: "detached triggers", variant: "detached" as const },
	])("when using $name", ({ variant }) => {
		describe("prop: actionsRef", () => {
			it("unmounts the menu when the `unmount` method is called", async () => {
				const { component } = await render(MenuRootBTestMenu, {
					variant,
					rootProps: {
						onOpenChange: (_open, details) => {
							details.preventUnmountOnClose();
						},
					},
				});

				const trigger = page.getByRole("button", { name: "Toggle" }).element();
				trigger.focus();
				await settle();

				await userEvent.keyboard("{Enter}");

				await vi.waitFor(() => {
					expect(page.getByRole("menu").query()).not.toBe(null);
				});

				await userEvent.click(trigger);

				await vi.waitFor(() => {
					expect(page.getByRole("menu").query()).not.toBe(null);
				});

				await new Promise((resolve) => {
					requestAnimationFrame(resolve);
				});

				component.unmount();
				await settle();

				await vi.waitFor(() => {
					expect(page.getByRole("menu").query()).toBe(null);
				});
			});
		});
	});
});
