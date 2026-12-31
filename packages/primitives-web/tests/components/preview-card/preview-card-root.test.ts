// PreviewCard.Root over time: opening on hover and focus after the delays, a controlled and a default
// `open`, Escape, and the actions. Hover delays run on fake clocks, the DOM read after `settle()`;
// a focus opens a card only while `:focus-visible`, so each case presses a key before it renders.
import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import {
	PREVIEW_CARD_CLOSE_DELAY as CLOSE_DELAY,
	PREVIEW_CARD_OPEN_DELAY as OPEN_DELAY,
} from "@sohedra/primitives-core/preview-card";
import type { ComponentProps } from "svelte";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { away, fakeHover, fakeLeave } from "../../kit/kit-hover.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";
import PreviewCardControlled from "./fixtures/preview-card-controlled.svelte";
import PreviewCardDemo from "./fixtures/preview-card-demo.svelte";

type DemoProps = ComponentProps<typeof PreviewCardDemo>;

describe("PreviewCard.Root", () => {
	beforeEach(async () => {
		await userEvent.keyboard("{Escape}");
	});

	/** The demo with these props, its trigger a link reading "Link". */
	function renderCard(props: Partial<DemoProps>) {
		return render(PreviewCardDemo, {
			...props,
			trigger: "Link",
			triggerProps: { href: "#", ...props.triggerProps },
		});
	}

	describe.each([
		{ name: "contained triggers", variant: "contained" as const },
		{ name: "detached triggers", variant: "detached" as const },
		{ name: "multiple detached triggers", variant: "multiple" as const },
	])("with $name", ({ variant }) => {
		describe("uncontrolled open", () => {
			useFakeTime();

			it("opens when the trigger is hovered", async () => {
				await renderCard({ variant });

				const trigger = page.getByRole("link", { name: "Link" }).element();

				await userEvent.hover(trigger);

				await rest(OPEN_DELAY);

				await settle();

				expect(page.getByText("Content", { exact: true }).element()).not.toBe(null);
			});

			it("closes when the trigger is unhovered", async () => {
				await renderCard({ variant });

				const trigger = page.getByRole("link", { name: "Link" }).element();

				await userEvent.hover(trigger);

				await rest(OPEN_DELAY);

				await settle();

				await away();

				await settle();

				await rest(CLOSE_DELAY);

				expect(page.getByText("Content", { exact: true }).query()).toBe(null);
			});

			it("opens when the trigger is focused", async () => {
				await renderCard({ variant });

				const trigger = page.getByRole("link", { name: "Link" }).element();

				trigger.focus();
				await settle();

				await rest(OPEN_DELAY);

				await settle();

				expect(page.getByText("Content", { exact: true }).element()).not.toBe(null);
			});

			it("closes when the trigger is blurred", async () => {
				await renderCard({ variant });

				const trigger = page.getByRole("link", { name: "Link" }).element();

				trigger.focus();
				await settle();
				await rest(OPEN_DELAY);
				await settle();

				trigger.blur();
				await settle();
				await rest(CLOSE_DELAY);

				expect(page.getByText("Content", { exact: true }).query()).toBe(null);
			});
		});

		describe("prop: onOpenChange", () => {
			useFakeTime();

			it("calls onOpenChange when the open state changes", async () => {
				const handleChange = vi.fn();

				await render(PreviewCardControlled, {
					variant,
					onOpenChange: (_nextOpen, _details, open) => {
						handleChange(open);
					},
				});

				expect(page.getByText("Content", { exact: true }).query()).toBe(null);

				const trigger = page.getByRole("link", { name: "Link" }).element();

				await userEvent.hover(trigger);

				await rest(OPEN_DELAY);

				await settle();

				expect(page.getByText("Content", { exact: true }).element()).not.toBe(null);

				await away();

				await settle();

				await rest(CLOSE_DELAY);

				expect(page.getByText("Content", { exact: true }).query()).toBe(null);
				expect(handleChange.mock.calls.length).toBe(2);
				expect(handleChange.mock.calls[0]![0]).toBe(false);
				expect(handleChange.mock.calls[1]![0]).toBe(true);
			});

			it("does not close after hovering out of a popup opened externally", async () => {
				const screen = await renderCard({ variant });

				await screen.rerender({ open: true });

				expect(page.getByText("Content", { exact: true }).query()).not.toBe(null);

				const positioner = page.getByTestId("positioner").element();

				dispatch(positioner, "mouseenter");
				await away();

				await settle();

				await rest(CLOSE_DELAY);

				await settle();

				expect(page.getByText("Content", { exact: true }).query()).not.toBe(null);
			});

			it("closes after hovering out of a popup opened by its trigger", async () => {
				await render(PreviewCardControlled, { variant });

				const trigger = page.getByRole("link", { name: "Link" }).element();

				await userEvent.hover(trigger);

				await rest(OPEN_DELAY);
				await settle();

				expect(page.getByText("Content", { exact: true }).query()).not.toBe(null);

				const positioner = page.getByTestId("positioner").element();

				dispatch(positioner, "mouseenter");
				await away();

				await settle();

				await rest(CLOSE_DELAY);
				await settle();

				expect(page.getByText("Content", { exact: true }).query()).toBe(null);
			});

			it("does not call onOpenChange again when the trigger is hovered again while open", async () => {
				const handleChange = vi.fn();

				await render(PreviewCardControlled, {
					variant,
					onOpenChange: (_nextOpen, _details, open) => {
						handleChange(open);
					},
				});

				expect(page.getByText("Content", { exact: true }).query()).toBe(null);

				const trigger = page.getByRole("link", { name: "Link" }).element();

				await userEvent.hover(trigger);

				await rest(OPEN_DELAY);

				await settle();

				expect(page.getByText("Content", { exact: true }).element()).not.toBe(null);
				expect(handleChange).toHaveBeenCalledTimes(1);

				// Leave and re-enter before the close delay runs out: the card stays open.
				await away();
				await userEvent.hover(trigger);

				await rest(OPEN_DELAY);
				await settle();

				expect(page.getByText("Content", { exact: true }).element()).not.toBe(null);
				expect(handleChange).toHaveBeenCalledTimes(1);
				expect(handleChange).toHaveBeenNthCalledWith(1, false);
			});
		});

		describe("prop: defaultOpen", () => {
			useFakeTime();

			it("closes when the trigger is unhovered after opening by default", async () => {
				await renderCard({ variant, rootProps: { defaultOpen: true } });

				expect(page.getByText("Content", { exact: true }).element()).not.toBe(null);

				const trigger = page.getByRole("link", { name: "Link" }).element();

				await userEvent.hover(trigger);
				await away();

				await settle();

				await rest(CLOSE_DELAY);

				expect(page.getByText("Content", { exact: true }).query()).toBe(null);
			});

			it("does not close after hovering out of a popup opened without trigger hover", async () => {
				await renderCard({ variant, rootProps: { defaultOpen: true } });

				expect(page.getByText("Content", { exact: true }).element()).not.toBe(null);

				const positioner = page.getByTestId("positioner").element();

				dispatch(positioner, "mouseenter");
				await away();

				await settle();

				await rest(CLOSE_DELAY);
				await settle();

				expect(page.getByText("Content", { exact: true }).element()).not.toBe(null);
			});
		});

		describe("prop: delay", () => {
			useFakeTime();

			it("opens after the rest delay by default", async () => {
				await renderCard({ variant, triggerProps: { delay: 100 } });

				const trigger = page.getByRole("link", { name: "Link" }).element();

				await userEvent.hover(trigger);

				await settle();

				expect(page.getByText("Content", { exact: true }).query()).toBe(null);

				await rest(100);

				await settle();

				expect(page.getByText("Content", { exact: true }).element()).not.toBe(null);
			});
		});

		describe("prop: closeDelay", () => {
			useFakeTime();

			it("closes after the close delay", async () => {
				await renderCard({ variant, triggerProps: { closeDelay: 100 } });

				const trigger = page.getByRole("link", { name: "Link" }).element();

				await userEvent.hover(trigger);

				await rest(OPEN_DELAY);

				await settle();

				expect(page.getByText("Content", { exact: true }).element()).not.toBe(null);

				await away();

				expect(page.getByText("Content", { exact: true }).element()).not.toBe(null);

				await rest(100);

				expect(page.getByText("Content", { exact: true }).query()).toBe(null);
			});
		});

		describe("dismissal", () => {
			useFakeTime();

			it("reopens on hover after Escape closes it", async () => {
				await renderCard({ variant, triggerProps: { delay: 100 } });

				const trigger = page.getByRole("link", { name: "Link" }).element();

				await userEvent.hover(trigger);

				await rest(100);
				await settle();

				expect(page.getByText("Content", { exact: true }).element()).not.toBe(null);

				await userEvent.keyboard("{Escape}");
				await settle();

				expect(page.getByText("Content", { exact: true }).query()).toBe(null);

				// The mouse's events only, without a pointerenter, which an Escape close can miss.
				dispatch(trigger, "mouseenter");
				dispatch(trigger, "mousemove", { movementX: 1, movementY: 1 });

				await rest(100);
				await settle();

				expect(page.getByText("Content", { exact: true }).element()).not.toBe(null);
			});
		});

		describe("prop: actionsRef", () => {
			it("unmounts the preview card when the `unmount` method is called", async () => {
				const screen = await renderCard({
					variant,
					rootProps: {
						onOpenChange: (_open, details) => {
							details.preventUnmountOnClose();
						},
					},
					triggerProps: {
						delay: 0,
						closeDelay: 0,
					},
				});

				const trigger = page.getByRole("link", { name: "Link" }).element();
				await userEvent.hover(trigger);

				await vi.waitFor(() => {
					expect(page.getByTestId("positioner").query()).not.toBe(null);
				});

				await userEvent.unhover(trigger);

				await vi.waitFor(() => {
					expect(page.getByTestId("positioner").query()).not.toBe(null);
				});

				screen.component.unmount();
				await settle();

				await vi.waitFor(() => {
					expect(page.getByTestId("positioner").query()).toBe(null);
				});
			});

			it("closes the preview card when the `close` method is called", async () => {
				const onOpenChange = vi.fn();

				const screen = await renderCard({
					variant,
					rootProps: { onOpenChange },
					triggerProps: { delay: 0 },
				});

				const trigger = page.getByRole("link", { name: "Link" }).element();
				await userEvent.hover(trigger);

				await vi.waitFor(() => {
					expect(page.getByTestId("popup").query()).not.toBe(null);
				});

				screen.component.close();
				await settle();

				await vi.waitFor(() => {
					expect(page.getByTestId("positioner").query()).toBe(null);
				});

				expect(trigger).not.toHaveAttribute("data-popup-open");
				expect(onOpenChange).toHaveBeenLastCalledWith(
					false,
					expect.objectContaining({ reason: REASONS.imperativeAction }),
				);
			});
		});
	});

	describe("opening and closing", () => {
		it.each(["contained", "detached", "multiple"] as const)(
			"opens on hover and closes after leaving (%s)",
			async (variant) => {
				await render(PreviewCardDemo, { variant, triggerProps: { delay: 0, closeDelay: 0 } });
				const trigger = page.getByTestId("trigger").element();
				expect(trigger.tagName).toBe("A");

				await userEvent.hover(trigger);
				await page.getByText("Content", { exact: true }).findElement();
				expect(trigger).toHaveAttribute("data-popup-open");

				await away();
				await expect.poll(() => page.getByText("Content", { exact: true }).query()).toBe(null);
			},
		);

		it("opens on focus after the delay and closes on Escape", async () => {
			await render(PreviewCardDemo, { triggerProps: { href: "#", delay: 0 } });

			// WebKit's Tab skips links: a script focus, after the key the file presses first.
			(page.getByTestId("trigger").element() as HTMLElement).focus();
			await page.getByText("Content", { exact: true }).findElement();
			expect(page.getByTestId("popup").element()).toHaveAttribute("data-instant", "focus");

			await userEvent.keyboard("{Escape}");
			await expect.poll(() => page.getByText("Content", { exact: true }).query()).toBe(null);
		});

		it("marks the kept-mounted popup instant `dismiss` when Escape closes it", async () => {
			await render(PreviewCardDemo, {
				triggerProps: { href: "#", delay: 0 },
				portalProps: { keepMounted: true },
			});

			(page.getByTestId("trigger").element() as HTMLElement).focus();
			await expect.element(page.getByTestId("popup")).toHaveAttribute("data-open");
			await userEvent.keyboard("{Escape}");

			await expect.element(page.getByTestId("popup")).not.toHaveAttribute("data-open");
			await expect.element(page.getByTestId("popup")).toHaveAttribute("data-instant", "dismiss");
		});
	});

	describe("the default delays", () => {
		useFakeTime();

		it("opens 600 ms after the pointer enters and closes 300 ms after it leaves", async () => {
			await render(PreviewCardDemo, { triggerProps: { href: "#" } });
			const trigger = page.getByTestId("trigger").element();

			// Fake time: the case counts the default delays to the millisecond.
			fakeHover(trigger);
			await rest(599);
			expect(page.getByText("Content", { exact: true }).query()).toBe(null);

			await rest(1);
			expect(page.getByText("Content", { exact: true }).element()).not.toBe(null);

			fakeLeave(trigger);
			await rest(299);
			expect(page.getByText("Content", { exact: true }).query()).not.toBe(null);

			await rest(1);
			expect(page.getByText("Content", { exact: true }).query()).toBe(null);
		});
	});
});
