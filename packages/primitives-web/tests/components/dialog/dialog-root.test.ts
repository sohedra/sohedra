// Dialog.Root: a native click after the opening press, trigger ownership, and for contained,
// detached and multiple detached triggers: dismissal wiring, ARIA, labels, onOpenChange, pointer
// dismissal, the exit transition, modality and stacked dialogs.

import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent, server } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { injectStyle, liftPopups } from "../../kit/kit-style.js";
import DialogPointerdownOpen from "./fixtures/dialog-pointerdown-open.svelte";
import DialogStackedDialogs from "./fixtures/dialog-stacked-dialogs.svelte";
import DialogTriggerMount from "./fixtures/dialog-trigger-mount.svelte";
import DialogVariantsTree from "./fixtures/dialog-variants-tree.svelte";

// A page's styles put each popup above its modal backdrop.
beforeEach(() => {
	liftPopups();
});

describe("Dialog.Root", () => {
	it.skipIf(server.browser !== "chromium")(
		"ignores a native click whose pointerdown opened the dialog",
		async () => {
			const { cdp } = await import("vitest/browser");
			const openChangeSpy = vi.fn();
			const documentClicks: MouseEvent[] = [];

			await render(DialogPointerdownOpen, {
				onOpenChange: (nextOpen: boolean, eventDetails: { reason: string }) => {
					openChangeSpy(nextOpen, eventDetails.reason);
				},
			});

			const openButton = page.getByRole("button", { name: "Open", exact: true }).element();
			const frame = window.frameElement as HTMLIFrameElement | null;
			const frameRect = frame?.getBoundingClientRect();
			const buttonRect = openButton.getBoundingClientRect();
			const buttonCenter = {
				x:
					(frameRect?.left ?? 0) +
					(frame?.clientLeft ?? 0) +
					buttonRect.left +
					buttonRect.width / 2,
				y: (frameRect?.top ?? 0) + (frame?.clientTop ?? 0) + buttonRect.top + buttonRect.height / 2,
			};
			const session = cdp();

			function recordClick(event: MouseEvent) {
				documentClicks.push(event);
			}

			document.addEventListener("click", recordClick, true);

			try {
				await session.send("Input.dispatchMouseEvent", { type: "mouseMoved", ...buttonCenter });
				await session.send("Input.dispatchMouseEvent", {
					type: "mousePressed",
					...buttonCenter,
					button: "left",
					buttons: 1,
					clickCount: 1,
				});
				await settle();

				await vi.waitFor(() => {
					expect(page.getByTestId("popup").query()).not.toBe(null);
				});

				await session.send("Input.dispatchMouseEvent", {
					type: "mouseReleased",
					...buttonCenter,
					button: "left",
					buttons: 0,
					clickCount: 1,
				});
				await settle();

				// The browser synthesizes the gesture's click asynchronously after the release.
				await vi.waitFor(() => {
					expect(documentClicks.some((event) => event.isTrusted)).toBe(true);
				});

				const trustedClick = documentClicks.find((event) => event.isTrusted);
				expect(trustedClick?.target).not.toBe(openButton);
				// The click lands outside the popup subtree, so it is evaluated as an outside press.
				expect(
					page
						.getByTestId("popup")
						.element()
						.contains(trustedClick?.target as Node),
				).toBe(false);
				expect(page.getByTestId("popup").query()).not.toBe(null);
				expect(openChangeSpy).not.toHaveBeenCalledWith(false, REASONS.outsidePress);

				// A fresh press observed while open still dismisses.
				await session.send("Input.dispatchMouseEvent", {
					type: "mousePressed",
					...buttonCenter,
					button: "left",
					buttons: 1,
					clickCount: 1,
				});
				await session.send("Input.dispatchMouseEvent", {
					type: "mouseReleased",
					...buttonCenter,
					button: "left",
					buttons: 0,
					clickCount: 1,
				});
				await settle();

				await vi.waitFor(() => {
					expect(page.getByTestId("popup").query()).toBe(null);
				});
				expect(openChangeSpy).toHaveBeenCalledWith(false, REASONS.outsidePress);
			} finally {
				document.removeEventListener("click", recordClick, true);
			}
		},
	);

	it("keeps trigger ownership when another trigger mounts while open", async () => {
		await render(DialogTriggerMount);
		const trigger1 = page.getByRole("button", { name: "Trigger 1", exact: true }).element();

		await userEvent.click(trigger1);

		const popup = await page.getByRole("dialog").findElement();
		const trigger1Controls = trigger1.getAttribute("aria-controls");

		expect(trigger1Controls).toBe(popup.getAttribute("id"));

		await userEvent.click(
			page.getByRole("button", { name: "Mount trigger 2", exact: true }).element(),
		);

		const trigger2 = page.getByRole("button", { name: "Trigger 2", exact: true }).element();
		expect(trigger1).toHaveAttribute("aria-expanded", "true");
		expect(trigger1.getAttribute("aria-controls")).toBe(trigger1Controls);
		expect(trigger2).toHaveAttribute("aria-expanded", "false");
		expect(trigger2).not.toHaveAttribute("aria-controls");
	});

	describe.each([
		{ name: "contained triggers", variant: "contained" as const },
		{ name: "detached triggers", variant: "detached" as const },
		{ name: "multiple detached triggers", variant: "multiple" as const },
	])("when using $name", ({ variant }) => {
		it("rewires dismiss interactions after closing and reopening", async () => {
			await render(DialogVariantsTree, { variant, rootProps: { modal: false } });

			const trigger = page.getByTestId("trigger").element();

			await userEvent.click(trigger);
			await vi.waitFor(() => {
				expect(page.getByRole("dialog").query()).not.toBe(null);
			});

			await userEvent.keyboard("[Escape]");
			await vi.waitFor(() => {
				expect(page.getByRole("dialog").query()).toBe(null);
			});

			await userEvent.click(trigger);
			await vi.waitFor(() => {
				expect(page.getByRole("dialog").query()).not.toBe(null);
			});

			await userEvent.click(document.body);
			await vi.waitFor(() => {
				expect(page.getByRole("dialog").query()).toBe(null);
			});
		});

		it("ARIA attributes", async () => {
			await render(DialogVariantsTree, {
				variant,
				open: true,
				rootProps: { modal: false },
				popupContent: "title-description",
				includeBackdrop: true,
			});

			const popup = page.getByRole("dialog").query();
			expect(popup).not.toBe(null);

			expect(page.getByText("title text", { exact: true }).element().getAttribute("id")).toBe(
				popup?.getAttribute("aria-labelledby"),
			);
			expect(page.getByText("description text", { exact: true }).element().getAttribute("id")).toBe(
				popup?.getAttribute("aria-describedby"),
			);
		});

		it("keeps accessible names and descriptions in sync when label parts change", async () => {
			await render(DialogVariantsTree, {
				variant,
				open: true,
				rootProps: { modal: false },
				popupContent: "dynamic-labels",
			});

			const popup = page.getByRole("dialog").element();
			const firstTitleId = page.getByText("Title 1", { exact: true }).element().getAttribute("id");
			const firstDescriptionId = page
				.getByText("Description 1", { exact: true })
				.element()
				.getAttribute("id");

			expect(popup.getAttribute("aria-labelledby")).toBe(firstTitleId);
			expect(popup.getAttribute("aria-describedby")).toBe(firstDescriptionId);

			await userEvent.click(
				page.getByRole("button", { name: "Change labels", exact: true }).element(),
			);

			const secondTitleId = page.getByText("Title 2", { exact: true }).element().getAttribute("id");
			const secondDescriptionId = page
				.getByText("Description 2", { exact: true })
				.element()
				.getAttribute("id");

			await vi.waitFor(() => {
				expect(popup.getAttribute("aria-labelledby")).toBe(secondTitleId);
			});
			await vi.waitFor(() => {
				expect(popup.getAttribute("aria-describedby")).toBe(secondDescriptionId);
			});
			expect(secondTitleId).not.toBe(firstTitleId);
			expect(secondDescriptionId).not.toBe(firstDescriptionId);

			await userEvent.click(
				page.getByRole("button", { name: "Change labels", exact: true }).element(),
			);

			await vi.waitFor(() => {
				expect(popup).not.toHaveAttribute("aria-labelledby");
			});
			await vi.waitFor(() => {
				expect(popup).not.toHaveAttribute("aria-describedby");
			});
		});

		describe("prop: onOpenChange", () => {
			it("reports no trigger when closing with an initial trigger id that is not mounted", async () => {
				const handleOpenChange = vi.fn();

				const { component } = await render(DialogVariantsTree, {
					variant: "contained",
					omitTrigger: true,
					rootProps: {
						defaultOpen: true,
						defaultTriggerId: "missing-trigger",
						modal: false,
						onOpenChange: handleOpenChange,
					},
				});

				component.close();
				await settle();

				expect(handleOpenChange.mock.calls.length).toBe(1);
				expect(handleOpenChange.mock.calls[0]![0]).toBe(false);
				expect(handleOpenChange.mock.calls[0]![1].reason).toBe(REASONS.imperativeAction);
				expect(handleOpenChange.mock.calls[0]![1].trigger).toBe(undefined);
			});

			it("calls onOpenChange with the reason for change when user clicks backdrop while the modal dialog is open", async () => {
				const handleOpenChange = vi.fn();

				await render(DialogVariantsTree, {
					variant,
					rootProps: { defaultOpen: true, onOpenChange: handleOpenChange },
				});

				await userEvent.click(document.querySelector('[role="presentation"]')!);

				expect(handleOpenChange.mock.calls.length).toBe(1);
				expect(handleOpenChange.mock.calls[0]![1].reason).toBe(REASONS.outsidePress);
			});

			it("calls onOpenChange with the reason for change when user clicks outside while the non-modal dialog is open", async () => {
				const handleOpenChange = vi.fn();

				await render(DialogVariantsTree, {
					variant,
					rootProps: { defaultOpen: true, onOpenChange: handleOpenChange, modal: false },
				});

				await userEvent.click(document.body);

				expect(handleOpenChange.mock.calls.length).toBe(1);
				expect(handleOpenChange.mock.calls[0]![1].reason).toBe(REASONS.outsidePress);
			});

			describe("clicks on user backdrop", () => {
				it("detects clicks on user backdrop", async () => {
					const handleOpenChange = vi.fn();

					await render(DialogVariantsTree, {
						variant,
						rootProps: { defaultOpen: true, onOpenChange: handleOpenChange },
						popupProps: { style: "position: fixed; z-index: 10" },
						includeBackdrop: true,
					});

					await userEvent.click(page.getByTestId("backdrop").element());

					expect(handleOpenChange.mock.calls.length).toBe(1);
					expect(handleOpenChange.mock.calls[0]![1].reason).toBe(REASONS.outsidePress);
				});

				it("does not change open state on non-main button clicks", async () => {
					const handleOpenChange = vi.fn();

					await render(DialogVariantsTree, {
						variant,
						rootProps: { defaultOpen: true, onOpenChange: handleOpenChange },
						includeBackdrop: true,
					});

					const backdrop = page.getByTestId("backdrop").element();
					await userEvent.pointer([
						{ target: backdrop },
						{ keys: "[MouseRight]", target: backdrop },
					]);

					expect(handleOpenChange.mock.calls.length).toBe(0);
				});
			});

			it("emits a single internal openchange when closing on Escape", async () => {
				const handleInternalOpenChange = vi.fn();
				await render(DialogVariantsTree, {
					variant,
					rootProps: { defaultOpen: true },
					popupContent: "spy",
					onInternalOpenChange: handleInternalOpenChange,
				});

				await userEvent.keyboard("[Escape]");
				await settle();

				expect(handleInternalOpenChange.mock.calls.length).toBe(1);
				expect(handleInternalOpenChange.mock.calls[0]![0]).toMatchObject({
					open: false,
					reason: REASONS.escapeKey,
				});
			});

			it("does not emit internal openchange when an Escape close is canceled", async () => {
				const handleInternalOpenChange = vi.fn();
				await render(DialogVariantsTree, {
					variant,
					rootProps: {
						defaultOpen: true,
						onOpenChange: (nextOpen, eventDetails) => {
							if (!nextOpen) {
								eventDetails.cancel();
							}
						},
					},
					popupContent: "spy",
					onInternalOpenChange: handleInternalOpenChange,
				});

				await userEvent.keyboard("[Escape]");
				await settle();

				expect(page.getByRole("dialog").query()).not.toBe(null);
				expect(handleInternalOpenChange.mock.calls.length).toBe(0);
			});
		});

		describe("prop: disablePointerDismissal", () => {
			it.each([
				{ disablePointerDismissal: true, expectDismissed: false, outcome: "does not close" },
				{ disablePointerDismissal: false, expectDismissed: true, outcome: "closes" },
				{ disablePointerDismissal: undefined, expectDismissed: true, outcome: "closes" },
			])(
				"$outcome the dialog when clicking outside if disablePointerDismissal=$disablePointerDismissal",
				async ({ disablePointerDismissal, expectDismissed }) => {
					const handleOpenChange = vi.fn();

					await render(DialogVariantsTree, {
						variant,
						outsideWrapper: true,
						rootProps: {
							defaultOpen: true,
							onOpenChange: handleOpenChange,
							disablePointerDismissal,
							modal: false,
						},
					});

					const outside = page.getByTestId("outside").element();

					dispatch(outside, "mousedown");
					await userEvent.click(outside);
					expect(handleOpenChange.mock.calls.length === 1).toBe(expectDismissed);
					expect(page.getByRole("dialog").query() === null).toBe(expectDismissed);
				},
			);
		});

		it("waits for the exit transition to finish before unmounting", async () => {
			injectStyle(`
		.dialog {
			opacity: 0;
			transition: opacity 200ms;
		}
		.dialog[data-open] {
			opacity: 1;
		}
	`);

			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;

			const notifyTransitionEnd = vi.fn();
			const onOpenChangeComplete = vi.fn();

			const screen = await render(DialogVariantsTree, {
				variant,
				open: true,
				rootProps: { modal: false, onOpenChangeComplete },
				portalProps: { keepMounted: true },
				popupProps: { class: "dialog", ontransitionend: notifyTransitionEnd },
			});
			// Closed once the opening is complete, so the browser has styled the open popup: a
			// transition starts only from a style the page has had.
			await vi.waitFor(() => {
				expect(onOpenChangeComplete).toHaveBeenCalledWith(true);
			});

			await screen.rerender({ open: false });
			expect(page.getByRole("dialog").query()).not.toBe(null);

			await vi.waitFor(() => {
				expect(page.getByRole("dialog").query()).toBe(null);
			});

			// The popup hides in the transition's `finished` callback, which runs before the browser
			// dispatches `transitionend`; Testing Library's `waitFor` resolves on that DOM change.
			await vi.waitFor(() => {
				expect(notifyTransitionEnd.mock.calls.length).toBe(1);
			});
		});

		describe("prop: modal", () => {
			it("makes other interactive elements on the page inert when a modal dialog is open", async () => {
				await render(DialogVariantsTree, {
					variant,
					rootProps: { defaultOpen: true, modal: true },
				});

				expect(document.querySelector('[role="presentation"]')).not.toBe(null);
			});

			it("does not make other interactive elements on the page inert when a non-modal dialog is open", async () => {
				await render(DialogVariantsTree, {
					variant,
					rootProps: { defaultOpen: true, modal: false },
				});

				expect(document.querySelector('[role="presentation"]')).toBe(null);
			});

			it("should render an internal backdrop when `true`", async () => {
				await render(DialogVariantsTree, {
					variant,
					rootProps: { modal: true },
					outsideButton: true,
				});

				const trigger = page.getByTestId("trigger").element();

				await userEvent.click(trigger);

				await vi.waitFor(() => {
					expect(page.getByRole("dialog").query()).not.toBe(null);
				});

				const popup = page.getByRole("dialog").element();

				// focus guard -> internal backdrop
				expect(popup.previousElementSibling?.previousElementSibling).toHaveAttribute(
					"role",
					"presentation",
				);
			});

			it("should not render an internal backdrop when `false`", async () => {
				await render(DialogVariantsTree, {
					variant,
					rootProps: { modal: false },
					outsideButton: true,
				});

				const trigger = page.getByTestId("trigger").element();

				await userEvent.click(trigger);

				await vi.waitFor(() => {
					expect(page.getByRole("dialog").query()).not.toBe(null);
				});

				const popup = page.getByRole("dialog").element();

				// focus guard -> internal backdrop
				expect(popup.previousElementSibling?.previousElementSibling).toBe(null);
			});
		});

		it("does not dismiss previous modal dialog when clicking new modal dialog", async () => {
			await render(DialogStackedDialogs, { variant });

			const trigger = page.getByRole("button", { name: "Open base", exact: true }).element();
			await userEvent.click(trigger);

			const nestedButton1 = page
				.getByRole("button", { name: "Open nested 1", exact: true })
				.element();
			await userEvent.click(nestedButton1);

			const nestedButton2 = page
				.getByRole("button", { name: "Open nested 2", exact: true })
				.element();
			await userEvent.click(nestedButton2);

			const finalDialog = page.getByText("Final nested", { exact: true }).element();

			expect(finalDialog).not.toBe(null);
		});

		it("dismisses non-nested dialogs one by one", async () => {
			await render(DialogStackedDialogs, { variant });

			const trigger = page.getByRole("button", { name: "Open base", exact: true }).element();
			await userEvent.click(trigger);

			const nestedButton1 = page
				.getByRole("button", { name: "Open nested 1", exact: true })
				.element();
			await userEvent.click(nestedButton1);

			const nestedButton2 = page
				.getByRole("button", { name: "Open nested 2", exact: true })
				.element();
			await userEvent.click(nestedButton2);

			const backdrops = Array.from(document.querySelectorAll('[role="presentation"]'));
			dispatch(backdrops[backdrops.length - 1]!, "click");

			await vi.waitFor(() => {
				expect(page.getByTestId("level-3").query()).toBe(null);
			});

			expect(page.getByTestId("level-2").element()).toBeInTheDocument();
			expect(page.getByTestId("level-1").element()).toBeInTheDocument();

			dispatch(backdrops[backdrops.length - 2]!, "click");

			await vi.waitFor(() => {
				expect(page.getByTestId("level-2").query()).toBe(null);
			});

			expect(page.getByTestId("level-1").element()).toBeInTheDocument();

			dispatch(backdrops[backdrops.length - 3]!, "click");

			await vi.waitFor(() => {
				expect(page.getByTestId("level-1").query()).toBe(null);
			});
		});
	});
});
