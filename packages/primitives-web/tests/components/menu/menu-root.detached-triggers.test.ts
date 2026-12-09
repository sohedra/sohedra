// <Menu.Root /> without a trigger: %s; supports an external anchor across reopen, keepMounted=%s;
// closes a sibling submenu without closing the root on %s; keeps an initially open submenu
// attached to the root; keeps one tree node for the menu when a real trigger renders $name…

import { beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { moveOnto, scriptedClick } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import MenuTriggerTriggerlessAnchor from "./fixtures/menu-trigger-triggerless-anchor.svelte";
import MenuTriggerTriggerlessInitialSubmenu from "./fixtures/menu-trigger-triggerless-initial-submenu.svelte";
import MenuTriggerTriggerlessNested from "./fixtures/menu-trigger-triggerless-nested.svelte";
import MenuTriggerTriggerlessRegistration from "./fixtures/menu-trigger-triggerless-registration.svelte";
import MenuTriggerTriggerlessSiblings from "./fixtures/menu-trigger-triggerless-siblings.svelte";

async function resetBrowserPointer() {
	await userEvent.unhover(document.body);
}

describe("<Menu.Root /> without a trigger", () => {
	beforeEach(resetBrowserPointer);

	async function focusItem(name: string) {
		const item = await vi.waitFor(() => page.getByRole("menuitem", { name }).element());
		item.focus();
		await settle();
		return item;
	}

	describe.each(["ltr", "rtl"] as const)("%s", (direction) => {
		it.each([false, true])(
			"keeps nested Escape and focus local, keepMounted=%s",
			async (keepMounted) => {
				const changed = vi.fn();
				await render(MenuTriggerTriggerlessNested, {
					direction,
					keepMounted,
					onOpenChange: changed,
				});
				const more = await focusItem("More");
				const root = page.getByRole("menu").element();
				const openKey = direction === "rtl" ? "{ArrowLeft}" : "{ArrowRight}";
				await userEvent.keyboard(openKey);
				await vi.waitFor(() =>
					expect(page.getByRole("menuitem", { name: "Leaf" }).element()).toHaveFocus(),
				);
				expect(changed).not.toHaveBeenCalled();
				expect(root).toHaveAttribute("data-open");

				await userEvent.keyboard("{Escape}");
				await vi.waitFor(() =>
					expect(page.getByRole("menuitem", { name: "Leaf" }).query()).toBeNull(),
				);
				expect(more).toHaveFocus();
				expect(changed).not.toHaveBeenCalled();
				await userEvent.keyboard("{Escape}");
				await vi.waitFor(() => expect(page.getByRole("menu").query()).toBeNull());
				expect(changed).toHaveBeenCalledExactlyOnceWith(
					false,
					expect.objectContaining({ reason: "escape-key" }),
				);
				expect(root.isConnected).toBe(keepMounted);
			},
		);
	});

	it.each([false, true])(
		"supports an external anchor across reopen, keepMounted=%s",
		async (keepMounted) => {
			const changed = vi.fn();
			await render(MenuTriggerTriggerlessAnchor, { keepMounted, changed });
			const anchor = page.getByRole("button", { name: "Open" }).element();
			// Open the submenu before the parent's deferred focus runs, then honor any frame
			// cancellations so stale parent work cannot mask a canceled submenu focus request.
			const frameCallbacks = new Map<number, FrameRequestCallback>();
			let frameId = 0;
			const requestFrame = vi
				.spyOn(window, "requestAnimationFrame")
				.mockImplementation((callback) => {
					frameId += 1;
					frameCallbacks.set(frameId, callback);
					return frameId;
				});
			const cancelFrame = vi.spyOn(window, "cancelAnimationFrame").mockImplementation((id) => {
				frameCallbacks.delete(id);
			});
			onTestFinished(() => {
				requestFrame.mockRestore();
				cancelFrame.mockRestore();
			});

			async function advanceFrame() {
				for (const [id, callback] of Array.from(frameCallbacks)) {
					if (frameCallbacks.delete(id)) {
						callback(performance.now());
					}
				}
				await settle();
			}

			async function openAndSelect() {
				// Scripted, as the original's: WebKit's real click leaves the clicked anchor unfocused.
				scriptedClick(anchor);
				await focusItem("More");
				await userEvent.keyboard("{ArrowRight}");
				const nested = await vi.waitFor(() =>
					page.getByRole("menuitem", { name: "Nested" }).element(),
				);
				await advanceFrame();
				await advanceFrame();
				await vi.waitFor(() => expect(nested).toHaveFocus());
				expect(changed).not.toHaveBeenCalled();
				await userEvent.click(nested);
				await advanceFrame();
				await vi.waitFor(() => expect(page.getByRole("menu").query()).toBeNull());
				expect(changed).toHaveBeenCalledExactlyOnceWith(false, "item-press");
				await vi.waitFor(() => expect(anchor).toHaveFocus());
				changed.mockClear();
			}
			await openAndSelect();
			await openAndSelect();
		},
	);

	it.each(["click", "hover"] as const)(
		"closes a sibling submenu without closing the root on %s",
		async (method) => {
			const changed = vi.fn();
			const firstChanged = vi.fn();
			await render(MenuTriggerTriggerlessSiblings, {
				openOnHover: method === "hover",
				onOpenChange: changed,
				onFirstOpenChange: firstChanged,
			});
			await userEvent[method](await focusItem("First"));
			await vi.waitFor(() => page.getByRole("menuitem", { name: "First item" }).element());
			firstChanged.mockClear();
			const second = page.getByRole("menuitem", { name: "Second" }).element();
			// The original's hover has no hit test: the First submenu's positioner, unstyled, lies over
			// Second, so a real pointer can't reach it. The hover is scripted.
			if (method === "hover") {
				moveOnto(second);
			} else {
				await userEvent.click(second);
			}
			await vi.waitFor(() => page.getByRole("menuitem", { name: "Second item" }).element());
			await vi.waitFor(() =>
				expect(page.getByRole("menuitem", { name: "First item" }).query()).toBeNull(),
			);
			expect(firstChanged).toHaveBeenCalledExactlyOnceWith(
				false,
				expect.objectContaining({
					reason: expect.stringMatching(
						method === "hover" ? /^(trigger-hover|sibling-open)$/ : /^sibling-open$/,
					),
				}),
			);
			expect(changed).not.toHaveBeenCalled();
		},
	);

	it("keeps an initially open submenu attached to the root", async () => {
		const changed = vi.fn();
		const completed = vi.fn();
		await render(MenuTriggerTriggerlessInitialSubmenu, {
			onOpenChange: changed,
			onOpenChangeComplete: completed,
		});
		await vi.waitFor(() => expect(completed).toHaveBeenCalledWith(true));
		expect(page.getByRole("menu").elements()).toHaveLength(2);
		expect(changed).not.toHaveBeenCalled();
	});

	// The menu's single tree node and its submenu's place under it are core cases
	// (menu-store.tree.svelte.test.ts).
	it.each([
		{ name: "from the start", initialTrigger: true },
		{ name: "later", initialTrigger: false },
	])(
		"keeps one tree node for the menu when a real trigger renders $name",
		async ({ initialTrigger }) => {
			const changed = vi.fn();
			await render(MenuTriggerTriggerlessRegistration, {
				initialTrigger,
				onOpenChange: changed,
			});
			await focusItem("More");
			await userEvent.keyboard("{F2}");
			const trigger = page.getByRole("button", { name: "Options" }).element();
			await userEvent.keyboard("{ArrowRight}");
			await vi.waitFor(() =>
				expect(page.getByRole("menuitem", { name: "Nested" }).element()).toHaveFocus(),
			);
			expect(changed).not.toHaveBeenCalled();
			await userEvent.keyboard("{Escape}");
			await vi.waitFor(() =>
				expect(page.getByRole("menuitem", { name: "Nested" }).query()).toBeNull(),
			);
			await userEvent.keyboard("{Escape}");
			await vi.waitFor(() => expect(page.getByRole("menu").query()).toBeNull());
			await vi.waitFor(() => expect(trigger).toHaveFocus());
		},
	);
});
