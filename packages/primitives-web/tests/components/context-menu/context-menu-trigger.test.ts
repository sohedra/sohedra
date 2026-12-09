// ContextMenu.Trigger: throws when rendered outside ContextMenu.Root; should open menu on right
// click (context menu event); adds open state attributes; should call onOpenChange when menu is
// opened via right click; does not cancel opening menu on mouseup after mousedown outside before…

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";
import ContextMenuDemo from "./fixtures/context-menu-demo.svelte";
import ContextMenuPortalInTrigger from "./fixtures/context-menu-portal-in-trigger.svelte";
import ContextMenuPortaledSubmenu from "./fixtures/context-menu-portaled-submenu.svelte";
import ContextMenuPreventHandler from "./fixtures/context-menu-prevent-handler.svelte";
import ContextMenuTriggerOutsideRoot from "./fixtures/context-menu-trigger-outside-root.svelte";

// A touch point as the trigger reads it. Desktop WebKit's `Touch` constructor throws ("Illegal
// constructor") and `TouchEvent` only takes real touches, so the events are plain `Event`s of the
// touch types carrying plain points, in every browser.

describe("ContextMenu.Trigger", () => {
	describe("interactions", () => {
		useFakeTime();

		it("throws when rendered outside ContextMenu.Root", async () => {
			const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

			try {
				await expect(render(ContextMenuTriggerOutsideRoot)).rejects.toThrow(
					"Sohedra: <ContextMenu.Trigger> must be placed within <ContextMenu.Root>.",
				);
			} finally {
				errorSpy.mockRestore();
			}
		});

		it("should open menu on right click (context menu event)", async () => {
			await render(ContextMenuDemo);

			dispatch(page.getByTestId("trigger").element(), "contextmenu");
			await settle();

			expect(page.getByRole("menu").query()).not.toBe(null);
		});

		it("adds open state attributes", async () => {
			await render(ContextMenuDemo, { rootProps: { defaultOpen: true } });

			const trigger = page.getByTestId("trigger").element();
			expect(trigger).toHaveAttribute("data-popup-open", "");

			await userEvent.keyboard("{Escape}");
			expect(trigger).not.toHaveAttribute("data-popup-open");
		});

		it("should call onOpenChange when menu is opened via right click", async () => {
			const onOpenChange = vi.fn();
			await render(ContextMenuDemo, { rootProps: { onOpenChange } });

			dispatch(page.getByTestId("trigger").element(), "contextmenu");
			await settle();

			expect(onOpenChange.mock.lastCall?.[0]).toBe(true);
		});

		it("does not cancel opening menu on mouseup after mousedown outside before 500ms", async () => {
			const onOpenChange = vi.fn();
			await render(ContextMenuDemo, { rootProps: { onOpenChange } });

			const trigger = page.getByTestId("trigger").element();
			dispatch(trigger, "mousedown");
			dispatch(trigger, "contextmenu");

			await rest(499);

			expect(onOpenChange.mock.calls.length).toBe(1);
			expect(onOpenChange.mock.lastCall?.[0]).toBe(true);

			dispatch(document.body, "mouseup");

			await rest(1);

			expect(onOpenChange.mock.calls.length).toBe(1);
		});

		it("cancels opening menu on mouseup after mousedown outside after 500ms", async () => {
			const onOpenChange = vi.fn();
			await render(ContextMenuDemo, { rootProps: { onOpenChange } });

			const trigger = page.getByTestId("trigger").element();
			dispatch(trigger, "mousedown");
			dispatch(trigger, "contextmenu");

			await rest(501);

			dispatch(document.body, "mouseup");

			expect(onOpenChange.mock.calls.length).toBe(2);
			expect(onOpenChange.mock.lastCall?.[0]).toBe(false);
		});

		it("keeps the menu open when the context-menu gesture ends inside its positioner", async () => {
			const onOpenChange = vi.fn();
			await render(ContextMenuDemo, { rootProps: { onOpenChange } });

			dispatch(page.getByTestId("trigger").element(), "contextmenu");
			await rest(501);
			dispatch(page.getByTestId("positioner").element(), "mouseup");

			expect(onOpenChange.mock.calls).toHaveLength(1);
			expect(page.getByRole("menu").query()).not.toBe(null);
		});

		it("keeps the root menu open when the context-menu gesture ends in a portaled submenu", async () => {
			const onOpenChange = vi.fn();
			await render(ContextMenuPortaledSubmenu, { onOpenChange });

			dispatch(page.getByTestId("trigger").element(), "contextmenu");
			await rest(501);
			dispatch(page.getByTestId("submenu-popup").element(), "mouseup");

			expect(onOpenChange.mock.calls).toHaveLength(1);
			expect(page.getByTestId("submenu-popup").query()).not.toBe(null);
		});

		it("aborts the pending document mouseup listener when the trigger unmounts", async () => {
			const onOpenChange = vi.fn();
			const view = await render(ContextMenuDemo, {
				rootProps: { onOpenChange },
			});

			dispatch(page.getByTestId("trigger").element(), "contextmenu");

			await view.rerender({ showTrigger: false });
			await settle();

			await rest(501);
			dispatch(document.body, "mouseup");

			expect(onOpenChange.mock.calls).toHaveLength(1);
			expect(page.getByRole("menu").query()).not.toBe(null);
		});

		describe("prop: disabled", () => {
			it("does not open on right-click when disabled", async () => {
				const onOpenChange = vi.fn();
				await render(ContextMenuDemo, {
					rootProps: { disabled: true, onOpenChange },
				});

				dispatch(page.getByTestId("trigger").element(), "contextmenu");
				await settle();

				expect(page.getByTestId("popup").query()).toBe(null);
				expect(onOpenChange.mock.calls.length).toBe(0);
			});

			it("does not block the native context menu when disabled", async () => {
				await render(ContextMenuDemo, { rootProps: { disabled: true } });

				const event = new MouseEvent("contextmenu", {
					bubbles: true,
					cancelable: true,
				});
				page.getByTestId("trigger").element().dispatchEvent(event);
				await settle();

				expect(event.defaultPrevented).toBe(false);
			});
		});

		it("blocks native context menus on both internal and external backdrops", async () => {
			await render(ContextMenuDemo, {
				rootProps: { defaultOpen: true },
				withBackdrop: true,
			});

			const internalBackdrop = document.querySelector(
				'[data-sohedra-portal] > [data-sohedra-inert][role="presentation"]',
			)!;
			const externalBackdrop = page.getByTestId("backdrop").element();
			const internalEvent = new MouseEvent("contextmenu", {
				bubbles: true,
				cancelable: true,
			});
			const externalEvent = new MouseEvent("contextmenu", {
				bubbles: true,
				cancelable: true,
			});
			const outsideEvent = new MouseEvent("contextmenu", {
				bubbles: true,
				cancelable: true,
			});

			internalBackdrop.dispatchEvent(internalEvent);
			externalBackdrop.dispatchEvent(externalEvent);
			document.body.dispatchEvent(outsideEvent);

			expect(internalEvent.defaultPrevented).toBe(true);
			expect(externalEvent.defaultPrevented).toBe(true);
			expect(outsideEvent.defaultPrevented).toBe(false);
		});

		it("blocks native context menus in a portal mounted inside the trigger DOM subtree", async () => {
			await render(ContextMenuPortalInTrigger);
			await settle();

			const event = new MouseEvent("contextmenu", {
				bubbles: true,
				cancelable: true,
			});
			page.getByTestId("popup").element().dispatchEvent(event);

			expect(event.defaultPrevented).toBe(true);
		});

		it("blocks the native context menu when oncontextmenu skips the Sohedra handler", async () => {
			await render(ContextMenuPreventHandler);

			const event = new MouseEvent("contextmenu", {
				bubbles: true,
				cancelable: true,
			});
			page.getByTestId("trigger").element().dispatchEvent(event);

			expect(event.defaultPrevented).toBe(true);
		});
	});
});
