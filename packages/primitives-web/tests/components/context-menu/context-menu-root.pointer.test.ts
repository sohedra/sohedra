// ContextMenu.Root pointer and touch: closes nested submenus when releasing the context menu
// pointer over an item; does not activate a submenu trigger when releasing the context menu pointer
// over it; ignores mouseup directly under the cursor when the context menu spawns there…

import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
// ContextMenu.Root: interactions; returns focus to the focused surface when closing with
// Shift+Tab; shifts a menu opened near the viewport's corner back into view without flipping;
// prop: collisionAvoidance…
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type * as UserAgent from "#lib/foundation/kernel/kernel-user-agent.js";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { useFakeTime } from "../../kit/kit-time.js";
import ContextMenuDemo from "./fixtures/context-menu-demo.svelte";
import ContextMenuSubmenu from "./fixtures/context-menu-submenu.svelte";

vi.mock("#lib/foundation/kernel/kernel-user-agent.js", async (importOriginal) => {
	const actual = await importOriginal<typeof UserAgent>();
	return {
		userAgent: {
			...actual.userAgent,
			os: { ...actual.userAgent.os, mac: true, apple: true },
		},
	};
});

describe("ContextMenu.Root", () => {
	describe("interactions", () => {
		useFakeTime();

		it("closes nested submenus when releasing the context menu pointer over an item", async () => {
			const rootOnOpenChange = vi.fn();
			const submenuOnOpenChange = vi.fn();

			await render(ContextMenuSubmenu, {
				rootProps: { onOpenChange: rootOnOpenChange },
				submenuProps: { defaultOpen: true, onOpenChange: submenuOnOpenChange },
				submenuTriggerProps: { delay: 1 },
			});

			dispatch(page.getByTestId("trigger").element(), "contextmenu", {
				clientX: 10,
				clientY: 10,
				button: 2,
			});
			await settle();

			await vi.waitFor(() => page.getByTestId("root-popup").element());

			await userEvent.hover(page.getByTestId("submenu-trigger").element());

			await vi.waitFor(() => page.getByTestId("submenu-popup").element());

			dispatch(page.getByTestId("submenu-item").element(), "mouseup", {
				button: 2,
			});
			await settle();

			await vi.waitFor(() => {
				expect(page.getByTestId("submenu-popup").query()).toBe(null);
			});
			await vi.waitFor(() => {
				expect(page.getByTestId("root-popup").query()).toBe(null);
			});

			expect(submenuOnOpenChange.mock.lastCall?.[0]).toBe(false);
			expect(submenuOnOpenChange.mock.lastCall?.[1].reason).toBe(REASONS.itemPress);
			expect(rootOnOpenChange.mock.lastCall?.[0]).toBe(false);
			expect(rootOnOpenChange.mock.lastCall?.[1].reason).toBe(REASONS.itemPress);
		});

		it("does not activate a submenu trigger when releasing the context menu pointer over it", async () => {
			const submenuOnOpenChange = vi.fn();

			await render(ContextMenuSubmenu, {
				submenuProps: { onOpenChange: submenuOnOpenChange },
				submenuTriggerProps: { openOnHover: false },
			});

			dispatch(page.getByTestId("trigger").element(), "contextmenu", {
				clientX: 20,
				clientY: 20,
				button: 2,
			});
			await vi.waitFor(() => page.getByTestId("root-popup").element());

			dispatch(document.body, "pointermove", { clientX: 24, clientY: 24 });
			dispatch(page.getByTestId("submenu-trigger").element(), "mouseup", {
				button: 2,
				clientX: 24,
				clientY: 24,
			});
			await settle();

			expect(page.getByTestId("submenu-popup").query()).toBe(null);
			expect(submenuOnOpenChange).not.toHaveBeenCalled();
		});

		it.each([0, -5])(
			"ignores mouseup directly under the cursor when the context menu spawns there (alignOffset %d)",
			async (alignOffset) => {
				const onOpenChange = vi.fn();

				await render(ContextMenuDemo, {
					rootProps: { onOpenChange },
					positionerProps: { alignOffset },
					withItem: true,
				});

				dispatch(page.getByTestId("trigger").element(), "contextmenu", {
					clientX: 12,
					clientY: 12,
					button: 2,
				});

				await vi.waitFor(() => page.getByTestId("popup").element());

				dispatch(page.getByTestId("item").element(), "mouseup", {
					button: 2,
					clientX: 12,
					clientY: 12,
				});

				await vi.waitFor(() => {
					expect(page.getByTestId("popup").query()).not.toBe(null);
				});

				expect(onOpenChange.mock.calls.length).toBe(1);
			},
		);

		it("allows mouseup after leaving the initial cursor point", async () => {
			const onOpenChange = vi.fn();

			await render(ContextMenuDemo, {
				rootProps: { onOpenChange },
				positionerProps: { alignOffset: 0 },
				withItem: true,
			});

			dispatch(page.getByTestId("trigger").element(), "contextmenu", {
				clientX: 20,
				clientY: 20,
				button: 2,
			});

			await vi.waitFor(() => page.getByTestId("popup").element());

			dispatch(document.body, "pointermove", { clientX: 24, clientY: 24 });
			dispatch(page.getByTestId("item").element(), "mouseup", {
				button: 2,
				clientX: 24,
				clientY: 24,
			});

			await vi.waitFor(() => {
				expect(page.getByTestId("popup").query()).toBe(null);
			});

			expect(onOpenChange.mock.lastCall?.[0]).toBe(false);
		});

		it("does not open when disabled", async () => {
			const onOpenChange = vi.fn();

			await render(ContextMenuDemo, {
				rootProps: { disabled: true, onOpenChange },
				withItem: true,
			});

			dispatch(page.getByTestId("trigger").element(), "contextmenu", {
				clientX: 10,
				clientY: 10,
				button: 2,
			});
			await settle();

			expect(page.getByTestId("popup").query()).toBe(null);
			expect(onOpenChange.mock.calls.length).toBe(0);
		});
	});
});
