// Menu.Root's open pipeline over time: requests made through a handle or the app's state, the
// instant type a controlled open keeps or drops, closes before the popup attaches, and the active
// trigger across a controlled close. Under fake time the DOM is read with plain `expect`.

import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { Menu } from "#lib/components/menu/index.js";

import { settle } from "../../kit/kit-frames.js";
import { fakeHover, fakeLeave } from "../../kit/kit-hover.js";
import { mockAnimations } from "../../kit/kit-measure.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";
import MenuAppOpen from "./fixtures/menu-app-open.svelte";
import MenuDemo from "./fixtures/menu-demo.svelte";
import MenuHandleRequests from "./fixtures/menu-handle-requests.svelte";
import MenuPortalContainer from "./fixtures/menu-portal-container.svelte";
import MenuRootCTestMenu from "./fixtures/menu-root-c-test-menu.svelte";

const TWO_TRIGGERS = [
	{ id: "trigger-a", text: "Trigger A" },
	{ id: "trigger-b", text: "Trigger B" },
];

describe("Menu.Root", () => {
	beforeEach(async () => {
		await userEvent.unhover(document.body);
	});

	describe.each([
		{ name: "contained triggers", variant: "contained" as const },
		{ name: "detached triggers", variant: "detached" as const },
	])("when using $name", ({ variant }) => {
		describe("SohedraChangeEventDetails", () => {
			it("unmounts on a later normal close after a preventUnmountOnClose cycle and reopen", async () => {
				let preventNextUnmount = true;
				await render(MenuRootCTestMenu, {
					variant,
					rootProps: {
						onOpenChange: (open, details) => {
							if (!open && preventNextUnmount) {
								preventNextUnmount = false;
								details.preventUnmountOnClose();
							}
						},
					},
				});

				const trigger = page.getByRole("button", { name: "Toggle" }).element();

				await userEvent.click(trigger);
				await vi.waitFor(() => {
					expect(page.getByRole("menu").query()).not.toBe(null);
				});

				await userEvent.click(trigger);
				await vi.waitFor(() => {
					expect(trigger).not.toHaveAttribute("data-popup-open");
				});
				expect(page.getByRole("menu").query()).not.toBe(null);

				await userEvent.click(trigger);
				await vi.waitFor(() => {
					expect(trigger).toHaveAttribute("data-popup-open");
				});

				await userEvent.click(trigger);
				await vi.waitFor(() => {
					expect(page.getByRole("menu").query()).toBe(null);
				});
			});
		});
	});

	describe("data-instant with a controlled open", () => {
		/** Opens the app-held menu with Enter on its trigger, which marks it `click`. */
		async function renderControlled() {
			const screen = await render(MenuAppOpen, { keepMounted: true });
			page.getByRole("button", { name: "Trigger" }).element().focus();
			await userEvent.keyboard("[Enter]");
			const popup = page.getByTestId("popup");
			await expect.element(popup).toHaveAttribute("data-open");
			expect(popup.element()).toHaveAttribute("data-instant", "click");
			return { screen, popup };
		}

		it("keeps the instant type of a close the app accepts", async () => {
			const { popup } = await renderControlled();

			await userEvent.keyboard("[Escape]");

			await expect.element(popup).not.toHaveAttribute("data-open");
			expect(popup.element()).toHaveAttribute("data-instant", "dismiss");
		});

		it("drops the open's instant type when the prop closes the popup", async () => {
			const { screen, popup } = await renderControlled();

			screen.component.setOpen(false);

			await expect.element(popup).not.toHaveAttribute("data-open");
			expect(popup.element()).not.toHaveAttribute("data-instant");
		});

		it("drops a dismissal's instant type when the prop reopens the popup", async () => {
			const { screen, popup } = await renderControlled();
			await userEvent.keyboard("[Escape]");
			await expect.element(popup).not.toHaveAttribute("data-open");

			screen.component.setOpen(true);

			await expect.element(popup).toHaveAttribute("data-open");
			expect(popup.element()).not.toHaveAttribute("data-instant");
		});
	});

	describe("closing before the popup attaches", () => {
		it("unmounts the popup when an effect closes it on mount", async () => {
			const onOpenChangeComplete = vi.fn();
			await render(MenuAppOpen, {
				initialOpen: true,
				closeFrom: "mount",
				rootProps: { onOpenChangeComplete },
			});

			await vi.waitFor(() => {
				expect(onOpenChangeComplete).toHaveBeenLastCalledWith(false);
			});
			expect(page.getByRole("menu", { includeHidden: true }).query()).toBe(null);
		});

		it("unmounts the popup when an effect closes it right after a press opens it", async () => {
			const onOpenChangeComplete = vi.fn();
			await render(MenuAppOpen, {
				closeFrom: "open",
				rootProps: { onOpenChangeComplete },
			});

			await userEvent.click(page.getByRole("button", { name: "Trigger" }));

			await vi.waitFor(() => {
				expect(onOpenChangeComplete).toHaveBeenLastCalledWith(false);
			});
			expect(page.getByRole("menu", { includeHidden: true }).query()).toBe(null);
		});
	});

	describe("open change requests", () => {
		describe("after a declined hover open", () => {
			useFakeTime();

			it("reports a close after the app declined a hover open without canceling it", async () => {
				const onOpenChange = vi.fn();
				await render(MenuAppOpen, {
					triggerProps: { openOnHover: true, delay: 0 },
					refuseReason: REASONS.triggerHover,
					onOpenChange: (open, details) => onOpenChange(open, details.reason),
				});
				const trigger = page.getByRole("button", { name: "Trigger" }).element();

				fakeHover(trigger);
				await rest(0);
				expect(onOpenChange).toHaveBeenCalledWith(true, REASONS.triggerHover);
				expect(page.getByRole("menu").query()).toBe(null);
				fakeLeave(trigger);
				await rest(100);

				// The store can't tell a declined open from one the app applies later, so the close is
				// reported.
				expect(onOpenChange).toHaveBeenLastCalledWith(false, REASONS.triggerHover);
			});

			it("doesn't report a close after the app canceled a hover open", async () => {
				const onOpenChange = vi.fn();
				await render(MenuAppOpen, {
					triggerProps: { openOnHover: true, delay: 0 },
					onOpenChange: (open, details) => {
						onOpenChange(open, details.reason);
						if (details.reason === REASONS.triggerHover) {
							details.cancel();
						}
					},
				});
				const trigger = page.getByRole("button", { name: "Trigger" }).element();

				fakeHover(trigger);
				await rest(0);
				expect(onOpenChange).toHaveBeenCalledWith(true, REASONS.triggerHover);
				fakeLeave(trigger);
				await rest(100);

				expect(onOpenChange.mock.calls).toEqual([[true, REASONS.triggerHover]]);
			});
		});

		it("reports two identical requests made in one tick twice", async () => {
			const handle = Menu.createHandle();
			const onOpenChange = vi.fn();
			await render(MenuHandleRequests, {
				handle,
				triggers: TWO_TRIGGERS,
				rootProps: { onOpenChange },
			});
			await userEvent.click(page.getByRole("button", { name: "Trigger A" }));
			await expect.element(page.getByRole("menu")).toBeInTheDocument();
			onOpenChange.mockClear();

			handle.open("trigger-b");
			handle.open("trigger-b");
			await settle();

			expect(onOpenChange).toHaveBeenCalledTimes(2);
			await expect
				.element(page.getByRole("button", { name: "Trigger B" }))
				.toHaveAttribute("aria-expanded", "true");
		});

		it("ignores a request made before the root has mounted", async () => {
			// The handle warns that no Root is mounted.
			vi.spyOn(console, "warn").mockImplementation(() => {});
			const onOpenChange = vi.fn();
			await render(MenuHandleRequests, {
				handle: Menu.createHandle(),
				request: "before-root",
				rootProps: { onOpenChange },
			});
			await settle();

			expect(onOpenChange).not.toHaveBeenCalled();
			expect(page.getByRole("menu").query()).toBe(null);
		});

		it("accepts a request made after the root has mounted in the same update", async () => {
			const onOpenChange = vi.fn();
			await render(MenuHandleRequests, {
				handle: Menu.createHandle(),
				request: "after-root",
				rootProps: { onOpenChange },
			});

			await expect.element(page.getByRole("menu")).toBeInTheDocument();
			expect(onOpenChange.mock.calls[0]![0]).toBe(true);
		});

		it("ignores a request identical to the open state the root holds", async () => {
			const handle = Menu.createHandle();
			const onOpenChange = vi.fn();
			await render(MenuHandleRequests, { handle, rootProps: { onOpenChange } });

			handle.open("trigger");
			await expect.element(page.getByRole("menu")).toBeInTheDocument();
			expect(onOpenChange).toHaveBeenCalledTimes(1);

			handle.open("trigger");
			await settle();

			expect(onOpenChange).toHaveBeenCalledTimes(1);
		});

		it("ignores a close request while the menu is already closed", async () => {
			const handle = Menu.createHandle();
			const onOpenChange = vi.fn();
			await render(MenuHandleRequests, { handle, rootProps: { onOpenChange } });
			expect(page.getByRole("menu").query()).toBe(null);

			handle.close();
			await settle();

			expect(onOpenChange).not.toHaveBeenCalled();
		});

		it("drops a request made after the root unmounts", async () => {
			// The handle warns that no Root is mounted.
			vi.spyOn(console, "warn").mockImplementation(() => {});
			const handle = Menu.createHandle();
			const onOpenChange = vi.fn();
			const screen = await render(MenuHandleRequests, {
				handle,
				rootProps: { onOpenChange },
			});
			await screen.rerender({ showRoot: false });

			handle.open("trigger");
			await settle();

			expect(onOpenChange).not.toHaveBeenCalled();
			expect(page.getByRole("menu").query()).toBe(null);
		});

		it("reports the active trigger for a close that carries no trigger", async () => {
			const handle = Menu.createHandle();
			const onOpenChange = vi.fn();
			await render(MenuHandleRequests, {
				handle,
				triggers: TWO_TRIGGERS,
				rootProps: { onOpenChange },
			});
			await userEvent.click(page.getByRole("button", { name: "Trigger B" }));
			await expect.element(page.getByRole("menu")).toBeInTheDocument();
			onOpenChange.mockClear();

			handle.close();
			await settle();

			expect(onOpenChange).toHaveBeenCalledTimes(1);
			expect(onOpenChange.mock.calls[0]![1].trigger).toBe(
				page.getByRole("button", { name: "Trigger B" }).element(),
			);
		});

		it("opens on hover after the hover event has been dispatched", async () => {
			const presentDuringEvent: boolean[] = [];
			await render(MenuDemo, { triggerProps: { openOnHover: true, delay: 0 } });
			const trigger = page.getByTestId("trigger").element();
			const recordMenu = () => presentDuringEvent.push(page.getByRole("menu").query() !== null);

			// The case is about the event's own dispatch: a listener added after the trigger's runs
			// once the menu has handled it.
			trigger.addEventListener("mouseenter", recordMenu);
			try {
				trigger.dispatchEvent(new MouseEvent("mouseenter"));
			} finally {
				trigger.removeEventListener("mouseenter", recordMenu);
			}

			await expect.element(page.getByRole("menu")).toBeInTheDocument();
			expect(presentDuringEvent).toEqual([false]);
		});
	});

	describe("controlled open interactions", () => {
		it("keeps the trigger that reopens the menu before its exit animation completes", async () => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			const screen = await render(MenuAppOpen, {
				triggers: ["Trigger 1", "Trigger 2"],
				keepMounted: true,
			});
			const trigger1 = page.getByRole("button", { name: "Trigger 1" });
			const trigger2 = page.getByRole("button", { name: "Trigger 2" });
			const popup = page.getByTestId("popup");

			await userEvent.click(trigger1);
			await expect.element(trigger1).toHaveAttribute("aria-expanded", "true");
			const exit = mockAnimations(popup.element() as HTMLElement);
			exit.start();

			screen.component.setOpen(false);
			await expect.element(popup).toHaveAttribute("data-ending-style");
			// The app holds the reopen back until after the exit animation's end has been handled.
			screen.component.holdWrites();
			await userEvent.click(trigger2);
			await vi.waitFor(() => {
				expect(screen.component.heldOpenValue()).toBe(true);
			});

			await exit.finish();
			await settle();
			screen.component.setOpen(true);
			await settle();

			await expect.element(trigger2).toHaveAttribute("aria-expanded", "true");
			await expect.element(trigger1).toHaveAttribute("aria-expanded", "false");
		});

		it("clears the active trigger when a controlled close completes without a reopen", async () => {
			const screen = await render(MenuAppOpen, {
				triggers: ["Trigger 1", "Trigger 2"],
			});
			const trigger1 = page.getByRole("button", { name: "Trigger 1" });

			await userEvent.click(trigger1);
			await expect.element(trigger1).toHaveAttribute("aria-expanded", "true");

			screen.component.setOpen(false);
			await expect.element(page.getByTestId("popup")).not.toBeInTheDocument();
			screen.component.setOpen(true);
			await expect.element(page.getByTestId("popup")).toBeInTheDocument();

			await expect.element(trigger1).toHaveAttribute("aria-expanded", "false");
		});
	});

	describe("prop: onOpenChangeComplete", () => {
		it("completes the initial opening once when a later update replaces the container", async () => {
			const completed = vi.fn();
			await render(MenuPortalContainer, {
				container: "replaced",
				defaultOpen: true,
				onOpenChangeComplete: completed,
			});

			await expect.element(page.getByTestId("second").getByRole("menu")).toBeInTheDocument();
			await settle();
			expect(completed).toHaveBeenCalledExactlyOnceWith(true);
		});
	});
});
