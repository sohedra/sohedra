// The viewport measures again once its subtree's animations finish (a transform moves the content
// without resizing it), lets go of a finished animation's target, ignores one that ends after the
// viewport has gone, and does without the Web Animations API.
import { createAttachmentKey } from "svelte/attachments";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { server } from "vitest/browser";

import { nextFrame, nextTask, settle } from "../../kit/kit-frames.js";
import ScrollAreaDemo from "./fixtures/scroll-area-demo.svelte";

/** A callback ref on the Viewport, as an attachment in its props. */
const viewportRef = (ref: (node: HTMLDivElement) => void) => ({ [createAttachmentKey()]: ref });

describe("ScrollArea.Viewport", () => {
	describe("subtree animations", () => {
		afterEach(() => vi.restoreAllMocks());

		it.skipIf(server.browser !== "chromium")(
			"releases a completed animation target while another animation is paused",
			async () => {
				const { cdp } = await import("vitest/browser");
				const session = cdp();
				let targetRef: WeakRef<HTMLDivElement> | undefined;
				let animationsRead = false;

				const screen = await render(ScrollAreaDemo, {
					viewportStyle: "",
					viewportProps: viewportRef((node) => {
						if (node.firstElementChild) {
							return;
						}

						const target = node.ownerDocument.createElement("div");
						const pausedTarget = node.ownerDocument.createElement("div");
						node.append(target, pausedTarget);
						targetRef = new WeakRef(target);

						for (const element of [target, pausedTarget]) {
							element.animate({ opacity: [0, 1] }, { duration: 1000, fill: "forwards" }).pause();
						}

						// A spy would retain the Animation objects in its recorded results.
						const getAnimations = node.getAnimations.bind(node);
						node.getAnimations = (options) => {
							animationsRead = true;
							return getAnimations(options);
						};
					}),
				});

				await vi.waitFor(() => expect(animationsRead).toBe(true));

				const viewport = screen.getByTestId("viewport").element();
				viewport.firstElementChild!.getAnimations()[0]!.finish();
				await settle();
				viewport.firstElementChild!.remove();
				await nextFrame();

				await session.send("HeapProfiler.collectGarbage");

				expect(targetRef!.deref()).toBeUndefined();
				expect(viewport.firstElementChild!.getAnimations()[0]!.playState).toBe("paused");
			},
		);

		it.each([
			["no infinite animation", undefined],
			["infinite iterations", { iterations: Infinity }],
			["infinite duration", { duration: Infinity, iterations: 1 }],
		] as const)(
			"recomputes overflow after a subtree animation finishes with %s",
			async (_description, infiniteTiming) => {
				vi.spyOn(ResizeObserver.prototype, "observe").mockImplementation(() => {});
				let scrollWidth = 100;
				let resolveAnimation: () => void = () => {};
				const finished = new Promise<void>((resolve) => {
					resolveAnimation = resolve;
				});
				const getAnimations = vi.fn(
					() =>
						[
							{ finished },
							...(infiniteTiming
								? [
										{
											finished: new Promise<void>(() => {}),
											effect: { getTiming: () => infiniteTiming },
										},
									]
								: []),
						] as unknown as Animation[],
				);

				const screen = await render(ScrollAreaDemo, {
					rootProps: { "data-testid": "root" },
					viewportStyle: "",
					viewportProps: viewportRef((node) => {
						Object.defineProperties(node, {
							clientHeight: { configurable: true, value: 100 },
							clientWidth: { configurable: true, value: 100 },
							scrollHeight: { configurable: true, value: 100 },
							scrollWidth: { configurable: true, get: () => scrollWidth },
							getAnimations: { configurable: true, value: getAnimations },
						});
					}),
					scrollbars: [{ orientation: "horizontal", props: { keepMounted: true } }],
				});

				const root = screen.getByTestId("root");
				await vi.waitFor(() => expect(getAnimations).toHaveBeenCalled());
				await expect.element(root).not.toHaveAttribute("data-has-overflow-x");

				scrollWidth = 1000;
				resolveAnimation();
				await finished;
				await settle();

				await expect.element(root).toHaveAttribute("data-has-overflow-x");
			},
		);

		it("ignores an animation finishing after its viewport unmounts", async () => {
			let resolveAnimation: () => void = () => {};
			const finished = new Promise<void>((resolve) => {
				resolveAnimation = resolve;
			});
			const getAnimations = vi.fn(() => [{ finished }] as unknown as Animation[]);

			const screen = await render(ScrollAreaDemo, {
				viewportStyle: "",
				viewportProps: viewportRef((node) => {
					Object.defineProperty(node, "getAnimations", {
						configurable: true,
						value: getAnimations,
					});
				}),
			});
			await vi.waitFor(() => expect(getAnimations).toHaveBeenCalled());

			// The `unmount` button.
			await screen.rerender({ viewportMounted: false });
			expect(screen.getByTestId("viewport").query()).toBe(null);

			resolveAnimation();
			await finished;
			await settle();
		});
	});

	describe("without the Web Animations API", () => {
		it("doesn't throw after mount", async () => {
			const errors: unknown[] = [];
			const onError = (event: ErrorEvent) => errors.push(event.error);
			window.addEventListener("error", onError);
			onTestFinished(() => window.removeEventListener("error", onError));
			let checked = false;

			await render(ScrollAreaDemo, {
				viewportStyle: "",
				viewportProps: viewportRef((node) => {
					Object.defineProperty(node, "getAnimations", {
						configurable: true,
						get: () => {
							checked = true;
							return undefined;
						},
					});
				}),
			});
			await vi.waitFor(() => expect(checked).toBe(true));
			await nextTask();

			expect(errors).toEqual([]);
		});
	});
});
