// Tooltip.Root's props: a controlled and a default `open`, `preventUnmountOnClose()`, the actions,
// `disabled`, `disableHoverablePopup` and `trackCursorAxis` as the Positioner shows them. Hover
// delays are time: those cases run on fake clocks and read the DOM with a plain `expect`.
import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { TOOLTIP_OPEN_DELAY as OPEN_DELAY } from "@sohedra/primitives-core/tooltip";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { settle } from "../../kit/kit-frames.js";
import { away, fakeLeave } from "../../kit/kit-hover.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";
import TooltipControlled from "./fixtures/tooltip-controlled.svelte";
import TooltipDemo from "./fixtures/tooltip-demo.svelte";
import TooltipRemount from "./fixtures/tooltip-remount.svelte";

const content = () => page.getByText("Content", { exact: true }).query();
const trigger = () => page.getByRole("button", { name: "Toggle" });
const positioner = () => page.getByTestId("positioner");

describe("Tooltip.Root", () => {
	describe.each([
		{ name: "contained triggers", variant: "contained" as const },
		{ name: "detached triggers", variant: "detached" as const },
		{ name: "multiple detached triggers", variant: "multiple" as const },
	])("with $name", ({ variant }) => {
		describe("a controlled open", () => {
			useFakeTime();

			it("calls onOpenChange when the open state changes", async () => {
				const handleChange = vi.fn();
				await render(TooltipControlled, {
					variant,
					onOpenChange: (_nextOpen, _details, open) => {
						handleChange(open);
					},
				});

				expect(content()).toBe(null);

				await userEvent.hover(trigger());
				await rest(OPEN_DELAY);

				expect(content()).not.toBe(null);

				// Fake time: the pointer leaves with no close delay to wait for.
				fakeLeave(trigger().element());
				await settle();

				expect(content()).toBe(null);
				expect(handleChange.mock.calls.length).toBe(2);
				expect(handleChange.mock.calls[0]![0]).toBe(false);
				expect(handleChange.mock.calls[1]![0]).toBe(true);
			});

			it("does not call onOpenChange again when the trigger is hovered again while open", async () => {
				const handleChange = vi.fn();
				await render(TooltipControlled, {
					variant,
					onOpenChange: (_nextOpen, _details, open) => {
						handleChange(open);
					},
				});

				expect(content()).toBe(null);

				await userEvent.hover(trigger());
				await rest(OPEN_DELAY);

				expect(content()).not.toBe(null);
				expect(handleChange).toHaveBeenCalledTimes(1);

				// Hovering the already-open trigger again doesn't request another open.
				await userEvent.hover(trigger());
				await rest(OPEN_DELAY);

				expect(content()).not.toBe(null);
				expect(handleChange).toHaveBeenCalledTimes(1);
				expect(handleChange).toHaveBeenNthCalledWith(1, false);
			});
		});

		describe("prop: defaultOpen", () => {
			it("closes when the pointer leaves the trigger after opening by default", async () => {
				await render(TooltipDemo, { variant, rootProps: { defaultOpen: true } });

				expect(content()).not.toBe(null);

				await userEvent.hover(trigger());
				await away();

				await expect.poll(content).toBe(null);
			});
		});

		describe("preventUnmountOnClose()", () => {
			it("does not prevent unmounting on later closes", async () => {
				let preventNextClose = true;
				await render(TooltipDemo, {
					variant,
					rootProps: {
						onOpenChange: (open, details) => {
							if (!open && preventNextClose) {
								preventNextClose = false;
								details.preventUnmountOnClose();
							}
						},
					},
					triggerProps: { delay: 0, closeDelay: 0 },
				});

				await userEvent.hover(trigger());
				await expect.poll(() => positioner().query()).not.toBe(null);

				await away();
				await expect.poll(() => positioner().query()).not.toBe(null);

				await userEvent.hover(trigger());
				await expect.element(trigger()).toHaveAttribute("data-popup-open");

				await away();
				await expect.poll(() => positioner().query()).toBe(null);
			});
		});

		describe("its actions", () => {
			it("unmounts the tooltip when the `unmount` method is called", async () => {
				const screen = await render(TooltipDemo, {
					variant,
					rootProps: {
						onOpenChange: (_open, details) => {
							details.preventUnmountOnClose();
						},
					},
				});

				await userEvent.hover(trigger());
				await expect.poll(() => positioner().query()).not.toBe(null);

				await away();
				await expect.poll(() => positioner().query()).not.toBe(null);

				screen.component.unmount();

				await expect.poll(() => positioner().query()).toBe(null);
			});

			it("closes the tooltip when the `close` method is called", async () => {
				const onOpenChange = vi.fn();
				const screen = await render(TooltipDemo, {
					variant,
					rootProps: { onOpenChange },
					triggerProps: { delay: 0 },
				});

				await userEvent.hover(trigger());
				await expect.poll(() => page.getByTestId("popup").query()).not.toBe(null);

				screen.component.close();

				await expect.poll(() => positioner().query()).toBe(null);

				expect(trigger().element()).not.toHaveAttribute("data-popup-open");
				expect(onOpenChange).toHaveBeenLastCalledWith(
					false,
					expect.objectContaining({ reason: REASONS.imperativeAction }),
				);
			});
		});

		describe("prop: disabled", () => {
			it("does not open when disabled", async () => {
				await render(TooltipDemo, {
					variant,
					rootProps: { disabled: true },
					triggerProps: { delay: 0 },
				});

				await userEvent.hover(trigger());
				await settle();

				expect(content()).toBe(null);

				await userEvent.tab();
				await settle();

				expect(content()).toBe(null);
			});

			it("does not open on focus when the trigger is disabled", async () => {
				await render(TooltipDemo, { variant, triggerProps: { disabled: true, delay: 0 } });

				// A disabled button can't take focus by Tab; a script still focuses it.
				(trigger().element() as HTMLElement).focus();
				await settle();

				expect(content()).toBe(null);
			});

			it("closes if open when becoming disabled", async () => {
				const screen = await render(TooltipDemo, {
					variant,
					rootProps: { defaultOpen: true },
					triggerProps: { delay: 0 },
				});

				expect(content()).not.toBe(null);

				await screen.rerender({ rootProps: { defaultOpen: true, disabled: true } });

				expect(content()).toBe(null);
			});

			it("does not throw when combined with defaultOpen", async () => {
				await render(TooltipDemo, { variant, rootProps: { defaultOpen: true, disabled: true } });

				expect(content()).toBe(null);
			});

			it("marks the trigger as disabled when the root is disabled", async () => {
				await render(TooltipDemo, { variant, rootProps: { disabled: true } });

				expect(trigger().element()).toHaveAttribute("data-trigger-disabled");
			});

			it("keeps the tooltip disabled when the root is disabled and the trigger opts back in", async () => {
				const onOpenChange = vi.fn();
				await render(TooltipDemo, {
					variant,
					rootProps: { disabled: true, onOpenChange },
					triggerProps: { disabled: false, delay: 0 },
				});

				expect(trigger().element()).toHaveAttribute("data-trigger-disabled");

				await userEvent.hover(trigger());
				await settle();

				expect(content()).toBe(null);
				expect(onOpenChange).not.toHaveBeenCalled();
			});

			it("reopens when enabled again if the close for `disabled` was canceled", async () => {
				const rootProps = {
					defaultOpen: true,
					onOpenChange: (open: boolean, details: { reason: string; cancel: () => void }) => {
						if (!open && details.reason === REASONS.disabled) {
							details.cancel();
						}
					},
				};
				const screen = await render(TooltipDemo, {
					variant,
					rootProps,
					triggerProps: { delay: 0 },
				});
				expect(content()).not.toBe(null);

				await screen.rerender({ rootProps: { ...rootProps, disabled: true } });
				await settle();
				expect(content()).toBe(null);

				await screen.rerender({ rootProps: { ...rootProps, disabled: false } });
				await settle();
				expect(content()).not.toBe(null);
			});
		});

		describe("prop: disableHoverablePopup", () => {
			it("lets pointer input through the positioner when `disableHoverablePopup` is true", async () => {
				await render(TooltipDemo, {
					variant,
					rootProps: { disableHoverablePopup: true },
					triggerProps: { delay: 0 },
				});

				await userEvent.hover(trigger());
				await expect.element(positioner()).toBeInTheDocument();

				expect((positioner().element() as HTMLElement).style.pointerEvents).toBe("none");
			});

			it("keeps pointer input on the positioner when `disableHoverablePopup` is false", async () => {
				await render(TooltipDemo, {
					variant,
					rootProps: { disableHoverablePopup: false },
					triggerProps: { delay: 0 },
				});

				await userEvent.hover(trigger());
				await expect.element(positioner()).toBeInTheDocument();

				expect((positioner().element() as HTMLElement).style.pointerEvents).toBe("");
			});
		});

		describe("prop: trackCursorAxis", () => {
			it("makes the positioner inert when tracking both axes", async () => {
				await render(TooltipDemo, {
					variant,
					rootProps: { trackCursorAxis: "both" },
					triggerProps: { delay: 0 },
				});

				await userEvent.hover(trigger());
				await expect.element(positioner()).toBeInTheDocument();

				expect((positioner().element() as HTMLElement).style.pointerEvents).toBe("none");
			});

			it("keeps the positioner hoverable when tracking a single axis", async () => {
				await render(TooltipDemo, {
					variant,
					rootProps: { trackCursorAxis: "x" },
					triggerProps: { delay: 0 },
				});

				await userEvent.hover(trigger());
				await expect.element(positioner()).toBeInTheDocument();

				expect((positioner().element() as HTMLElement).style.pointerEvents).toBe("");
			});
		});
	});

	describe("preventUnmountOnClose() with a handle", () => {
		it("unmounts on a normal close after a prevented close and an initially open remount", async () => {
			await render(TooltipRemount);
			const toggle = page.getByRole("button", { name: "Toggle" });

			await userEvent.click(page.getByRole("button", { name: "Open tooltip" }));
			await expect.poll(() => positioner().query()).not.toBe(null);

			await userEvent.click(page.getByRole("button", { name: "Close tooltip" }));
			await expect.element(toggle).not.toHaveAttribute("data-popup-open");
			expect(positioner().query()).not.toBe(null);

			await userEvent.click(page.getByRole("button", { name: "Unmount root" }));
			expect(positioner().query()).toBe(null);

			await userEvent.click(page.getByRole("button", { name: "Remount open" }));
			await expect.element(toggle).toHaveAttribute("data-popup-open");
			expect(positioner().query()).not.toBe(null);

			await userEvent.click(page.getByRole("button", { name: "Close tooltip" }));
			await expect.poll(() => positioner().query()).toBe(null);
		});
	});
});
