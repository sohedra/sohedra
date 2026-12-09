// Menu enter transition: plays the enter transition for a submenu that is open when its parent
// opens; plays the enter transition for a controlled-open submenu when its parent opens; does not
// play the enter transition for a menu that is open on the first render; does not play the enter…

import { afterEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { scriptedClick } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import MenuInstantNested from "./fixtures/menu-instant-nested.svelte";
import MenuPartsEnterTransitionMenu from "./fixtures/menu-parts-enter-transition-menu.svelte";

const activeTrackers: Array<{ stop(): void }> = [];
const activeTimeouts: number[] = [];

/**
 * Records whether `selector` ever matches an element. Polls per frame because the tracked
 * attributes may be present for only a single frame. `stop()` cancels the pending frame, and every
 * tracker is also stopped in `afterEach` in case a test fails before reaching `stop()`.
 */
function trackSelector(selector: string) {
	let seen = false;
	let frame: number;

	function sample() {
		if (document.querySelector(selector)) {
			seen = true;
		}
		frame = requestAnimationFrame(sample);
	}
	frame = requestAnimationFrame(sample);

	const tracker = {
		seen: () => seen,
		stop() {
			cancelAnimationFrame(frame);
		},
	};
	activeTrackers.push(tracker);
	return tracker;
}

/**
 * Records whether an element ever carries `[data-starting-style]`, which is what drives the enter
 * transition.
 */
function trackStartingStyle(testId: string) {
	return trackSelector(`[data-testid="${testId}"][data-starting-style]`);
}

/** Waits `ms`; every timeout is cleared in `afterEach`, so none leaks into a later test. */
async function waitMs(ms: number) {
	await new Promise<void>((resolve) => {
		activeTimeouts.push(window.setTimeout(resolve, ms));
	});
	await settle();
}

describe("Menu enter transition", () => {
	afterEach(() => {
		activeTrackers.splice(0).forEach((tracker) => tracker.stop());
		activeTimeouts.splice(0).forEach((timeout) => clearTimeout(timeout));
	});

	async function openWithKeyboard() {
		const trigger = page.getByRole("button", { name: "Trigger" }).element();
		trigger.focus();
		await settle();
		await userEvent.keyboard("[Enter]");
	}

	it("plays the enter transition for a submenu that is open when its parent opens", async () => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;

		const submenuTracker = trackStartingStyle("submenu-popup");

		await render(MenuPartsEnterTransitionMenu, { submenu: "default-open" });

		await userEvent.click(page.getByRole("button", { name: "Trigger" }).element());

		await vi.waitFor(() => {
			expect(page.getByTestId("submenu-popup").query()).not.toBe(null);
		});
		await vi.waitFor(() => {
			expect(submenuTracker.seen()).toBe(true);
		});
	});

	it("plays the enter transition for a controlled-open submenu when its parent opens", async () => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;

		const submenuTracker = trackStartingStyle("submenu-popup");

		await render(MenuPartsEnterTransitionMenu, {
			submenu: "bound",
			submenuOpen: true,
		});

		await userEvent.click(page.getByRole("button", { name: "Trigger" }).element());

		await vi.waitFor(() => {
			expect(page.getByTestId("submenu-popup").query()).not.toBe(null);
		});
		await vi.waitFor(() => {
			expect(submenuTracker.seen()).toBe(true);
		});
	});

	it("does not play the enter transition for a menu that is open on the first render", async () => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;

		const menuTracker = trackStartingStyle("menu-popup");

		await render(MenuPartsEnterTransitionMenu, {
			defaultOpen: true,
			submenu: "none",
		});

		await vi.waitFor(() => {
			expect(page.getByTestId("menu-popup").query()).not.toBe(null);
		});

		await waitMs(100);

		expect(menuTracker.seen()).toBe(false);
	});

	it("does not play the enter transition for a submenu inside a menu that is open on the first render", async () => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;

		const menuTracker = trackStartingStyle("menu-popup");
		const submenuTracker = trackStartingStyle("submenu-popup");

		await render(MenuPartsEnterTransitionMenu, {
			defaultOpen: true,
			submenu: "default-open",
		});

		await vi.waitFor(() => {
			expect(page.getByTestId("submenu-popup").query()).not.toBe(null);
		});

		await waitMs(100);

		expect(menuTracker.seen()).toBe(false);
		expect(submenuTracker.seen()).toBe(false);
	});

	it("does not play the enter transition for a submenu when the parent popup is kept mounted", async () => {
		// Known limitation: with a `keepMounted` parent the submenu subtree exists from page load, so
		// its mount cannot be tied to the parent's reveal and the submenu appears without a
		// transition when the parent opens.
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;

		const submenuTracker = trackStartingStyle("submenu-popup");

		await render(MenuPartsEnterTransitionMenu, {
			keepMounted: true,
			submenu: "default-open",
		});

		// A scripted click, as the original's: the open submenu's backdrop covers the trigger.
		scriptedClick(page.getByRole("button", { name: "Trigger" }));

		await vi.waitFor(() => {
			expect(page.getByTestId("menu-popup").element()).toBeVisible();
		});

		await waitMs(100);

		expect(submenuTracker.seen()).toBe(false);
	});

	it("plays the enter transition for a submenu opened by the user", async () => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;

		const submenuTracker = trackStartingStyle("submenu-popup");

		await render(MenuPartsEnterTransitionMenu, {
			defaultOpen: true,
			withItem: false,
			submenu: "closed",
		});

		await userEvent.click(page.getByRole("menuitem", { name: "Submenu" }).element());

		await vi.waitFor(() => {
			expect(page.getByTestId("submenu-popup").query()).not.toBe(null);
		});
		await vi.waitFor(() => {
			expect(submenuTracker.seen()).toBe(true);
		});
	});

	it("plays the enter transition for a submenu whose parent opened instantly", async () => {
		// `data-instant` is a styling hint: suppressing the enter transition is the consumer's
		// choice, not the framework's.
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;

		const submenuTracker = trackStartingStyle("submenu-popup");

		await render(MenuPartsEnterTransitionMenu, { submenu: "default-open" });

		await openWithKeyboard();

		await vi.waitFor(() => {
			expect(page.getByTestId("submenu-popup").query()).not.toBe(null);
		});
		await vi.waitFor(() => {
			expect(submenuTracker.seen()).toBe(true);
		});
	});

	it.each([
		{ name: "an initially open submenu", submenu: "default-open" as const },
		{ name: "a submenu that mounts with open set", submenu: "bound" as const },
	])("marks $name as instant when its parent opened instantly", async ({ submenu }) => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;

		const submenuInstantTracker = trackSelector(
			'[data-testid="submenu-popup"][data-instant="click"]',
		);

		await render(MenuPartsEnterTransitionMenu, {
			submenu,
			submenuOpen: true,
		});

		await openWithKeyboard();

		await vi.waitFor(() => {
			expect(page.getByTestId("submenu-popup").query()).not.toBe(null);
		});
		expect(page.getByTestId("menu-popup").element()).toHaveAttribute("data-instant", "click");
		// The submenu carries the inherited value during its enter frames only: it is cleared once
		// the initial reveal settles, so it cannot suppress later transitions.
		await vi.waitFor(() => {
			expect(submenuInstantTracker.seen()).toBe(true);
		});
		await vi.waitFor(() => {
			expect(page.getByTestId("submenu-popup").element()).not.toHaveAttribute("data-instant");
		});
	});

	it("clears the inherited instant type after the initial open", async () => {
		// The inherited `instantType` must not outlive the initial reveal: controlled `open` flips
		// bypass `setOpen`, so a value that stuck around would render `[data-instant]` on every
		// subsequent open and suppress transitions that should play.
		const view = await render(MenuPartsEnterTransitionMenu, {
			submenu: "bound",
			submenuOpen: true,
		});

		await openWithKeyboard();

		await vi.waitFor(() => {
			expect(page.getByTestId("submenu-popup").query()).not.toBe(null);
		});
		await vi.waitFor(() => {
			expect(page.getByTestId("submenu-popup").element()).not.toHaveAttribute("data-instant");
		});

		await view.rerender({ submenuOpen: false });
		await vi.waitFor(() => {
			expect(page.getByTestId("submenu-popup").query()).toBe(null);
		});

		await view.rerender({ submenuOpen: true });
		await vi.waitFor(() => {
			expect(page.getByTestId("submenu-popup").query()).not.toBe(null);
		});
		expect(page.getByTestId("submenu-popup").element()).not.toHaveAttribute("data-instant");
	});

	it("clears the inherited instant type when a controlled close interrupts the entry", async () => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;

		// The transition keeps the animations-finished cleanup pending long enough for the controlled
		// close to interrupt it; there is no ending style, so closing unmounts without delay.
		const view = await render(MenuPartsEnterTransitionMenu, {
			submenu: "bound",
			submenuOpen: true,
			css: `
        [data-testid='submenu-popup'] {
          opacity: 1;
          transition: opacity 300ms linear;
        }
        [data-testid='submenu-popup'][data-starting-style] {
          opacity: 0;
        }
      `,
		});

		await openWithKeyboard();

		await vi.waitFor(() => {
			expect(page.getByTestId("submenu-popup").query()).not.toBe(null);
		});

		// Close before the 300ms enter transition finishes, then reopen.
		await view.rerender({ submenuOpen: false });
		await vi.waitFor(() => {
			expect(page.getByTestId("submenu-popup").query()).toBe(null);
		});

		await view.rerender({ submenuOpen: true });
		await vi.waitFor(() => {
			expect(page.getByTestId("submenu-popup").query()).not.toBe(null);
		});
		expect(page.getByTestId("submenu-popup").element()).not.toHaveAttribute("data-instant");
	});

	it("clears the inherited instant type when the popup is not initially rendered", async () => {
		// With the popup subtree omitted at mount (e.g. suspended or waiting on data), there is no
		// element for the animations-finished callback to watch, and a ref assignment alone never
		// reruns the clearing effect.
		const view = await render(MenuPartsEnterTransitionMenu, {
			submenu: "default-open",
			showPopup: false,
		});

		await openWithKeyboard();

		await vi.waitFor(() => {
			expect(page.getByTestId("menu-popup").element()).toHaveAttribute("data-instant", "click");
		});
		// Give the reveal time to settle while the submenu popup is absent.
		await waitMs(100);

		await view.rerender({ showPopup: true });
		await vi.waitFor(() => {
			expect(page.getByTestId("submenu-popup").query()).not.toBe(null);
		});
		expect(page.getByTestId("submenu-popup").element()).not.toHaveAttribute("data-instant");
	});

	it("does not mark a closed submenu as instant when it is later opened programmatically", async () => {
		// A submenu that mounts closed during the parent's enter transition must not inherit the
		// parent's `instantType`: a later programmatic open (controlled `open` flip) does not go
		// through `setOpen`, so a seeded value would never be cleared.
		const view = await render(MenuPartsEnterTransitionMenu, {
			submenu: "bound-default-open",
			submenuOpen: false,
		});

		await openWithKeyboard();

		await vi.waitFor(() => {
			expect(page.getByTestId("menu-popup").query()).not.toBe(null);
		});
		expect(page.getByTestId("menu-popup").element()).toHaveAttribute("data-instant", "click");

		await view.rerender({ submenuOpen: true });

		await vi.waitFor(() => {
			expect(page.getByTestId("submenu-popup").query()).not.toBe(null);
		});
		expect(page.getByTestId("submenu-popup").element()).not.toHaveAttribute("data-instant");
	});
	describe("data-instant", () => {
		const openButton = () => page.getByRole("button", { name: "Open" });

		/** Opens the menu with a click and moves the keyboard highlight to the submenu trigger. */
		async function focusSubmenuTrigger() {
			await userEvent.click(openButton());
			const submenuTrigger = page.getByTestId("submenu-trigger");
			await expect.element(submenuTrigger).toBeVisible();
			await userEvent.keyboard("[ArrowDown]");
			await userEvent.keyboard("[ArrowDown]");
			await expect.element(submenuTrigger).toHaveFocus();
		}

		it("is absent when a mouse click opens the menu", async () => {
			await render(MenuInstantNested);

			await userEvent.click(openButton());

			await expect.element(page.getByTestId("popup")).toBeVisible();
			await expect.element(page.getByTestId("popup")).not.toHaveAttribute("data-instant");
		});

		it('is "click" when an arrow key opens the menu', async () => {
			await render(MenuInstantNested);

			openButton().element().focus();
			await userEvent.keyboard("[ArrowDown]");

			await expect.element(page.getByTestId("popup")).toHaveAttribute("data-instant", "click");
		});

		it('is "click" when an arrow key opens a submenu', async () => {
			await render(MenuInstantNested);
			await focusSubmenuTrigger();

			await userEvent.keyboard("[ArrowRight]");

			await expect
				.element(page.getByTestId("submenu-popup"))
				.toHaveAttribute("data-instant", "click");
		});

		it('is "dismiss" when an arrow key closes a submenu', async () => {
			await render(MenuInstantNested, { keepSubmenuMounted: true });
			await focusSubmenuTrigger();

			// Enter opens it, so the instant type it starts with differs from the close's.
			await userEvent.keyboard("[Enter]");
			const submenuPopup = page.getByTestId("submenu-popup");
			await expect.element(submenuPopup).toHaveAttribute("data-open");
			await expect.element(submenuPopup).toHaveAttribute("data-instant", "click");
			// Focus enters the submenu a frame after it opens; a key sent before that goes to the
			// trigger, where ArrowLeft does nothing.
			await expect.element(page.getByRole("menuitem", { name: "Sub item" })).toHaveFocus();

			await userEvent.keyboard("[ArrowLeft]");

			await expect.element(submenuPopup).toHaveAttribute("data-closed");
			await expect.element(submenuPopup).toHaveAttribute("data-instant", "dismiss");
		});
	});
});
