// A Root on a handle: opening and closing from the Root's first effects, remounts that leave no
// stale payload or state, handle swaps on a live Root, and several Roots sharing one handle.

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { Dialog } from "#lib/components/dialog/index.js";

import { settle } from "../../kit/kit-frames.js";
import { liftPopups } from "../../kit/kit-style.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";
import DialogDetachedDirtyHandle from "./fixtures/dialog-detached-dirty-handle.svelte";
import DialogDetachedHandleSwap from "./fixtures/dialog-detached-handle-swap.svelte";
import DialogDetachedHandleToggle from "./fixtures/dialog-detached-handle-toggle.svelte";
import DialogDetachedOpenByIdOnMount from "./fixtures/dialog-detached-open-by-id-on-mount.svelte";
import DialogDetachedPayloadRoot from "./fixtures/dialog-detached-payload-root.svelte";
import DialogDetachedRunOnMount from "./fixtures/dialog-detached-run-on-mount.svelte";
import DialogDetachedTransitioningRoots from "./fixtures/dialog-detached-transitioning-roots.svelte";

// A page's styles put each popup above its modal backdrop.
beforeEach(() => {
	liftPopups();
});

const warnedNoRoot = (consoleWarn: { mock: { calls: unknown[][] } }) =>
	consoleWarn.mock.calls.some(
		([message]) =>
			typeof message === "string" && message.includes("no root using this handle is mounted"),
	);

describe("Dialog.Root", () => {
	describe("handle-backed root ownership", () => {
		it("opens from a descendant layout effect on initial mount", async () => {
			const handle = Dialog.createHandle<number>();
			const consoleWarn = vi.spyOn(console, "warn").mockImplementation(() => {});

			await render(DialogDetachedRunOnMount, { handle, run: () => handle.open(null) });

			const detachedWarned = warnedNoRoot(consoleWarn);
			consoleWarn.mockRestore();

			expect(detachedWarned).toBe(false);
			expect(handle.isOpen).toBe(true);
		});

		it("opens with a payload from a descendant layout effect on initial mount", async () => {
			const handle = Dialog.createHandle<number>();
			const consoleWarn = vi.spyOn(console, "warn").mockImplementation(() => {});

			await render(DialogDetachedRunOnMount, {
				handle,
				run: () => handle.openWithPayload(8),
				showPayload: true,
			});

			const detachedWarned = warnedNoRoot(consoleWarn);
			consoleWarn.mockRestore();

			expect(detachedWarned).toBe(false);
			expect(handle.isOpen).toBe(true);
			expect(page.getByTestId("payload").element().textContent).toBe("8");
		});

		it("closes from a descendant layout effect on an initially open root", async () => {
			const handle = Dialog.createHandle<number>();
			const consoleWarn = vi.spyOn(console, "warn").mockImplementation(() => {});

			await render(DialogDetachedRunOnMount, {
				handle,
				run: () => handle.close(),
				defaultOpen: true,
			});

			const detachedWarned = warnedNoRoot(consoleWarn);
			consoleWarn.mockRestore();

			expect(detachedWarned).toBe(false);
			expect(handle.isOpen).toBe(false);
		});

		it("ignores openWithPayload() after the root unmounts and keeps the remounted root without payload", async () => {
			const handle = Dialog.createHandle<number>();

			const screen = await render(DialogDetachedPayloadRoot, { handle, mounted: true });
			await screen.rerender({ mounted: false });

			const consoleWarn = vi.spyOn(console, "warn").mockImplementation(() => {});
			try {
				handle.openWithPayload(8);
				expect(
					consoleWarn.mock.calls.filter(
						([message]) =>
							typeof message === "string" &&
							message.includes("openWithPayload() was called while no root using this handle"),
					),
				).toHaveLength(1);
			} finally {
				consoleWarn.mockRestore();
			}
			expect(handle.isOpen).toBe(false);

			await screen.rerender({ mounted: true });
			expect(handle.isOpen).toBe(false);
			expect(page.getByTestId("payload").element().textContent).toBe("No payload");
		});

		it("attaches a fresh root store when the handle prop changes to a previously dirtied handle", async () => {
			const handleA = Dialog.createHandle<number>();
			const handleB = Dialog.createHandle<number>();

			await render(DialogDetachedDirtyHandle, { handleA, handleB });

			handleB.openWithPayload(8);
			await settle();
			await vi.waitFor(() => {
				expect(page.getByRole("dialog").element()).toBeVisible();
			});
			expect(page.getByTestId("dirty-payload").element().textContent).toBe("8");

			await userEvent.click(
				page.getByRole("button", { name: "Unmount dirty root", exact: true }).element(),
			);
			expect(handleB.isOpen).toBe(false);
			expect(page.getByRole("dialog").query()).toBe(null);
			expect(page.getByTestId("payload").element().textContent).toBe("No payload");

			await userEvent.click(
				page.getByRole("button", { name: "Switch to handle B", exact: true }).element(),
			);
			expect(handleB.isOpen).toBe(false);
			expect(page.getByRole("dialog").query()).toBe(null);
			expect(page.getByTestId("payload").element().textContent).toBe("No payload");

			const trigger = page.getByRole("button", { name: "Trigger", exact: true }).element();
			await userEvent.click(trigger);

			await vi.waitFor(() => {
				expect(page.getByRole("dialog").element()).toBeVisible();
			});
			expect(page.getByTestId("payload").element().textContent).toBe("1");
			expect(trigger).toHaveAttribute("aria-expanded", "true");
		});

		it("keeps a handle-backed dialog open and controllable across handle swaps on a live root", async () => {
			const handleA = Dialog.createHandle();
			const handleB = Dialog.createHandle();

			await render(DialogDetachedHandleSwap, { handleA, handleB });
			const trigger = page.getByRole("button", { name: "Trigger", exact: true }).element();

			await userEvent.click(trigger);
			await vi.waitFor(() => {
				expect(page.getByRole("dialog").element()).toBeVisible();
			});

			// The store is owned by the Root, so swapping the handle re-attaches it without resetting state.
			await userEvent.click(
				page.getByRole("button", { name: "Use handle B", exact: true }).element(),
			);
			expect(page.getByRole("dialog").element()).toBeVisible();
			expect(handleB.isOpen).toBe(true);
			expect(handleA.isOpen).toBe(false);
			await vi.waitFor(() => {
				expect(trigger.getAttribute("aria-controls")).toBe(
					page.getByRole("dialog").element().getAttribute("id"),
				);
			});

			// Swapping back to a previously-attached handle keeps working (no stale registrations).
			await userEvent.click(
				page.getByRole("button", { name: "Use handle A", exact: true }).element(),
			);
			expect(page.getByRole("dialog").element()).toBeVisible();
			expect(handleA.isOpen).toBe(true);
			expect(handleB.isOpen).toBe(false);

			// The currently-attached handle controls the live dialog.
			handleA.close();
			await settle();
			await vi.waitFor(() => {
				expect(page.getByRole("dialog").query()).toBe(null);
			});
		});

		it("attaches and detaches a handle when the prop toggles on a live root", async () => {
			const handle = Dialog.createHandle();
			const consoleWarn = vi.spyOn(console, "warn").mockImplementation(() => {});

			await render(DialogDetachedHandleToggle, { handle });
			const trigger = page.getByRole("button", { name: "Trigger", exact: true }).element();

			handle.open("trigger");
			await settle();
			expect(handle.isOpen).toBe(false);
			expect(page.getByRole("dialog").query()).toBe(null);

			await userEvent.click(
				page.getByRole("button", { name: "Toggle handle", exact: true }).element(),
			);
			handle.open("trigger");
			await settle();

			await vi.waitFor(() => {
				expect(page.getByRole("dialog").element()).toBeVisible();
			});
			expect(trigger.getAttribute("aria-controls")).toBe(
				page.getByRole("dialog").element().getAttribute("id"),
			);

			handle.close();
			await settle();
			await vi.waitFor(() => {
				expect(page.getByRole("dialog").query()).toBe(null);
			});

			await userEvent.click(
				page.getByRole("button", { name: "Toggle handle", exact: true }).element(),
			);
			handle.open("trigger");
			await settle();
			expect(handle.isOpen).toBe(false);
			expect(page.getByRole("dialog").query()).toBe(null);

			const detachedWarnings = consoleWarn.mock.calls.filter(
				([message]) =>
					typeof message === "string" && message.includes("no root using this handle is mounted"),
			);
			consoleWarn.mockRestore();
			// Logged once per test: the second detach repeats the first warning's text.
			expect(detachedWarnings).toHaveLength(1);
		});

		it("associates the requested trigger when opened by id in the same commit a root attaches", async () => {
			const handle = Dialog.createHandle<number>();

			await render(DialogDetachedOpenByIdOnMount, { handle });

			await vi.waitFor(() => {
				expect(page.getByRole("dialog").element()).toBeVisible();
			});

			// The requested trigger is associated (ARIA + its own payload), not the other detached trigger.
			const requestedTrigger = page
				.getByRole("button", { name: "Trigger", exact: true, includeHidden: true })
				.element();
			const otherTrigger = page
				.getByRole("button", { name: "Other", exact: true, includeHidden: true })
				.element();
			expect(requestedTrigger).toHaveAttribute("aria-expanded", "true");
			expect(requestedTrigger.getAttribute("aria-controls")).toBe(
				page.getByRole("dialog").element().getAttribute("id"),
			);
			expect(otherTrigger).not.toHaveAttribute("aria-controls");
			expect(page.getByTestId("payload").element().textContent).toBe("5");
		});

		describe("multiple roots sharing one handle", () => {
			// Fake timers so the deferred overlap check only runs when ticked, after the handoff settles.
			useFakeTime();

			const overlapWarned = (consoleWarn: { mock: { calls: unknown[][] } }) =>
				consoleWarn.mock.calls.some(
					([message]: unknown[]) =>
						typeof message === "string" && message.includes("more than one mounted root"),
				);

			it("does not warn when one root replaces another during a route transition", async () => {
				const handle = Dialog.createHandle();
				const consoleWarn = vi.spyOn(console, "warn").mockImplementation(() => {});

				const screen = await render(DialogDetachedTransitioningRoots, {
					handle,
					phase: "outgoing",
				});
				// The incoming root mounts while the outgoing one is still mounted (overlap)...
				await screen.rerender({ phase: "overlap" });
				// ...then the outgoing root unmounts, completing a clean handoff, all before the deferred
				// check runs.
				await screen.rerender({ phase: "incoming" });

				await rest(20);

				expect(overlapWarned(consoleWarn)).toBe(false);
				consoleWarn.mockRestore();
			});

			it("keeps the newer root attached after the older root unmounts", async () => {
				const handle = Dialog.createHandle();

				const screen = await render(DialogDetachedTransitioningRoots, {
					handle,
					phase: "outgoing",
				});
				await screen.rerender({ phase: "overlap" });
				await screen.rerender({ phase: "incoming" });

				await rest(20);

				handle.open(null);
				await settle();

				expect(page.getByText("Incoming", { exact: true }).element()).toBeVisible();
				expect(page.getByText("Outgoing", { exact: true }).query()).toBe(null);
				expect(handle.isOpen).toBe(true);
			});

			it("restores control to the previous root when a newer overlapping root detaches", async () => {
				const handle = Dialog.createHandle();
				const consoleWarn = vi.spyOn(console, "warn").mockImplementation(() => {});

				const screen = await render(DialogDetachedTransitioningRoots, {
					handle,
					phase: "outgoing",
				});
				// The incoming root mounts while the outgoing one is still mounted (overlap)...
				await screen.rerender({ phase: "overlap" });
				// ...then the transition is canceled: the newer (incoming) root unmounts first while the
				// older (outgoing) root stays mounted.
				await screen.rerender({ phase: "outgoing" });

				await rest(20);

				// The still-mounted outgoing root regains control of the handle instead of being left inert.
				handle.open(null);
				await settle();

				expect(page.getByText("Outgoing", { exact: true }).element()).toBeVisible();
				expect(page.getByText("Incoming", { exact: true }).query()).toBe(null);
				expect(handle.isOpen).toBe(true);
				// A canceled transient overlap should not warn.
				expect(overlapWarned(consoleWarn)).toBe(false);
				consoleWarn.mockRestore();
			});

			it("keeps the root attached through Strict Mode effect replay", async () => {
				const handle = Dialog.createHandle();
				const consoleWarn = vi.spyOn(console, "warn").mockImplementation(() => {});

				await render(DialogDetachedTransitioningRoots, { handle, phase: "single" });

				await rest(20);

				expect(overlapWarned(consoleWarn)).toBe(false);
				consoleWarn.mockRestore();

				handle.open(null);
				await settle();

				expect(page.getByText("Strict Mode Dialog", { exact: true }).element()).toBeVisible();
				expect(handle.isOpen).toBe(true);
			});
		});
	});
});
