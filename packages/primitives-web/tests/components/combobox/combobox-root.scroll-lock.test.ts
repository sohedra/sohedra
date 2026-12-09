// Combobox.Root (scroll-lock): applies scroll lock when a touch-opened popup covers the viewport
// width; does not apply scroll lock when a touch-opened popup is narrower than the viewport

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import ComboboxTree from "./fixtures/combobox-tree.svelte";

/** The `isScrollLocked` (packages/react/test/scrollLock.ts). */
function isScrollLocked(doc: Document = document) {
	return (
		doc.documentElement.style.overflow === "hidden" ||
		doc.documentElement.hasAttribute("data-sohedra-scroll-locked") ||
		doc.body.style.overflow === "hidden"
	);
}

function touchTree(positionerStyle: string) {
	return {
		items: ["Apple"],
		rendered: [{ value: "Apple", text: "Apple" }],
		withTrigger: true,
		positionerProps: { style: positionerStyle },
		rootProps: { modal: true },
	};
}

describe("Combobox.Root", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("scroll locking", () => {
		describe("touch scroll lock", () => {
			it("applies scroll lock when a touch-opened popup covers the viewport width", async () => {
				await render(ComboboxTree, touchTree("width: calc(100vw - 10px)"));

				const trigger = page.getByTestId("trigger").element();

				dispatch(trigger, "pointerdown", { pointerType: "touch" });
				dispatch(trigger, "mousedown");

				await vi.waitFor(() => page.getByRole("listbox").element());

				await vi.waitFor(() => {
					expect(isScrollLocked(trigger.ownerDocument)).toBe(true);
				});
			});

			it("does not apply scroll lock when a touch-opened popup is narrower than the viewport", async () => {
				await render(ComboboxTree, touchTree("width: 240px"));

				const trigger = page.getByTestId("trigger").element();

				dispatch(trigger, "pointerdown", { pointerType: "touch" });
				dispatch(trigger, "mousedown");

				await vi.waitFor(() => page.getByRole("listbox").element());

				await new Promise<void>((resolve) => {
					requestAnimationFrame(() => resolve());
				});
				await settle();

				expect(isScrollLocked(trigger.ownerDocument)).toBe(false);
			});
		});
	});
});
