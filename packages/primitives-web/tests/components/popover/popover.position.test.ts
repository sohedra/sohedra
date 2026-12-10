// Popover's positioning: where the popup goes, where it is first shown in a local portal, and what
// follows changes made while it is open (a moved trigger, changed collision options, inline styles
// set by others).
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { nextFrame } from "../../kit/kit-frames.js";
import PopoverAutofocus from "./fixtures/popover-autofocus.svelte";
import PopoverDemo from "./fixtures/popover-demo.svelte";
import PopoverLocalPortal from "./fixtures/popover-local-portal.svelte";

function internalBackdrop() {
	const backdrop = document.querySelector<HTMLElement>('[role="presentation"][data-sohedra-inert]');
	if (!backdrop) {
		throw new Error("no internal backdrop");
	}
	return backdrop;
}

describe("Popover.Positioner", () => {
	it("positions the popup below the trigger", async () => {
		await render(PopoverDemo, { title: "Title" });
		await userEvent.click(page.getByRole("button", { name: "Toggle" }));
		await expect.element(page.getByRole("dialog")).toBeVisible();
		const positioner = page.getByRole("dialog").element().parentElement!;
		await vi.waitFor(() => expect(positioner.style.transform).toMatch(/translate/));
		expect(positioner).toHaveAttribute("data-side", "bottom");
		expect(positioner.style.getPropertyValue("--transform-origin")).not.toBe("");
	});

	it("keeps an inline property set by others when its position updates", async () => {
		const screen = await render(PopoverDemo, {
			rootProps: { defaultOpen: true },
			positionerProps: { sideOffset: 0 },
		});
		// The position is a transform once positioned.
		const positioner = await vi.waitFor(() => {
			const element = page.getByTestId("positioner").element() as HTMLElement;
			expect(element.style.getPropertyValue("transform")).not.toBe("");
			return element;
		});
		const transform = positioner.style.getPropertyValue("transform");
		positioner.style.setProperty("--accent", "red");

		await screen.rerender({ positionerProps: { sideOffset: 20 } });

		await vi.waitFor(() =>
			expect(positioner.style.getPropertyValue("transform")).not.toBe(transform),
		);
		expect(positioner.style.getPropertyValue("--accent")).toBe("red");
	});

	it("moves the modal backdrop's trigger cut-out when the trigger moves while open", async () => {
		await render(PopoverDemo, { rootProps: { modal: true }, triggers: ["Open"] });
		const trigger = page.getByRole("button", { name: "Open" }).element() as HTMLElement;
		await userEvent.click(trigger);
		await vi.waitFor(() => {
			expect(internalBackdrop().style.clipPath).toContain(
				`${trigger.getBoundingClientRect().left}px`,
			);
		});

		trigger.style.marginLeft = "173px";
		// A layout change without a resize of the viewport: the resize the positioning listens to.
		window.dispatchEvent(new Event("resize"));

		const { left } = trigger.getBoundingClientRect();
		await vi.waitFor(() => {
			expect(internalBackdrop().style.clipPath).toContain(`${left}px`);
		});
	});

	it("recomputes when collisionAvoidance changes while open", async () => {
		const screen = await render(PopoverDemo, {
			open: true,
			triggerProps: {
				style: "position: fixed; bottom: 10px; left: 100px; width: 100px; height: 20px",
			},
			popupProps: { style: "width: 100px; height: 100px" },
			// No anchor tracking: only the option change itself can recompute.
			positionerProps: { disableAnchorTracking: true },
		});
		const positioner = page.getByTestId("positioner");
		await expect.element(positioner).toHaveAttribute("data-side", "top");

		await screen.rerender({
			positionerProps: { disableAnchorTracking: true, collisionAvoidance: { side: "none" } },
		});

		await expect.element(positioner).toHaveAttribute("data-side", "bottom");
	});

	it("recomputes when collisionBoundary changes while open", async () => {
		const screen = await render(PopoverDemo, {
			open: true,
			triggerProps: {
				style: "position: fixed; top: 200px; left: 100px; width: 100px; height: 20px",
			},
			popupProps: { style: "width: 100px; height: 100px" },
			// No anchor tracking: only the option change itself can recompute.
			positionerProps: { disableAnchorTracking: true },
		});
		const positioner = page.getByTestId("positioner");
		await expect.element(positioner).toHaveAttribute("data-side", "bottom");

		// A boundary ending just below the trigger leaves no room underneath.
		await screen.rerender({
			positionerProps: {
				disableAnchorTracking: true,
				collisionBoundary: { x: 0, y: 0, width: 1000, height: 230 },
			},
		});

		await expect.element(positioner).toHaveAttribute("data-side", "top");
	});

	describe("in a portal inside a scrolling element", () => {
		/** Every place the Positioner is shown at, from each DOM change while it is visible. */
		function recordShownPositions() {
			const shown: { left: number; top: number }[] = [];
			const observer = new MutationObserver(() => {
				const positioner = page.getByTestId("positioner").query();
				if (positioner && getComputedStyle(positioner).opacity !== "0") {
					const { left, top } = positioner.getBoundingClientRect();
					shown.push({ left, top });
				}
			});
			observer.observe(document.body, { attributes: true, childList: true, subtree: true });
			onTestFinished(() => observer.disconnect());
			return shown;
		}

		async function expectFirstShownWhereItSettles(shown: { left: number; top: number }[]) {
			const positioner = page.getByTestId("positioner");
			await expect.element(page.getByRole("link", { name: "Learn more" })).toHaveFocus();
			await expect.poll(() => getComputedStyle(positioner.element()).opacity).not.toBe("0");
			await nextFrame();
			const settled = positioner.element().getBoundingClientRect();
			expect(shown.length).toBeGreaterThan(0);
			for (const position of shown) {
				expect(position.left).toBeCloseTo(settled.left, 1);
				expect(position.top).toBeCloseTo(settled.top, 1);
			}
			const scroller = page.getByTestId("scroller").element();
			expect([scroller.scrollLeft, scroller.scrollTop]).toEqual([0, 0]);
		}

		it.each([
			{ opening: "a click", keepMounted: false },
			{ opening: "a click", keepMounted: true },
			{ opening: "Enter", keepMounted: false },
			{ opening: "Enter", keepMounted: true },
		])(
			"is first shown where it settles on $opening, twice (keepMounted: $keepMounted)",
			async ({ opening, keepMounted }) => {
				await render(PopoverLocalPortal, { keepMounted });
				const shown = recordShownPositions();
				const trigger = page.getByRole("button", { name: "Trigger" });
				const open = async () => {
					shown.length = 0;
					if (opening === "Enter") {
						(trigger.element() as HTMLElement).focus();
						await userEvent.keyboard("{Enter}");
					} else {
						await userEvent.click(trigger);
					}
					await expectFirstShownWhereItSettles(shown);
				};

				await open();
				await userEvent.keyboard("{Escape}");
				await expect.element(trigger).toHaveAttribute("aria-expanded", "false");
				await nextFrame();
				await open();
			},
		);

		it.each([false, true])(
			"is first shown where it settles when open on mount (keepMounted: %s)",
			async (keepMounted) => {
				const shown = recordShownPositions();
				await render(PopoverLocalPortal, { keepMounted, defaultOpen: true });

				await expectFirstShownWhereItSettles(shown);
			},
		);
	});

	it.each([
		{ opening: "a click", keepMounted: false },
		{ opening: "a click", keepMounted: true },
		{ opening: "the open prop", keepMounted: false },
		{ opening: "the open prop", keepMounted: true },
	])(
		"doesn't scroll the page to an autofocused input on $opening (keepMounted: $keepMounted)",
		async ({ opening, keepMounted }) => {
			onTestFinished(() => window.scrollTo(0, 0));
			const screen = await render(PopoverAutofocus, { keepMounted });
			window.scrollTo(0, 1000);
			await nextFrame();
			expect(window.scrollY).toBe(1000);

			if (opening === "a click") {
				await userEvent.click(page.getByRole("button", { name: "Open" }));
			} else {
				// With the body focused, as after a page load: Svelte's `autofocus` focuses the input.
				(document.activeElement as HTMLElement | null)?.blur();
				await screen.rerender({ open: true });
			}

			await expect.element(page.getByRole("textbox", { name: "Name" })).toHaveFocus();
			expect(window.scrollY).toBe(1000);
		},
	);
});
