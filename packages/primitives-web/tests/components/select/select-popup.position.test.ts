// Select.Popup aligned with its trigger: kept aligned at browser zoom, after reopening, on a
// scrolled page and near its min-height, resized as its list scrolls against max-height and the
// available height, and closed on a window resize. Cases that need exact sizes stub the geometry.

import { createAttachmentKey } from "svelte/attachments";
import { afterEach, describe, expect, it, onTestFinished } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, server, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import SelectAlignedGeometry from "./fixtures/select-aligned-geometry.svelte";
import SelectDemo from "./fixtures/select-demo.svelte";
import SelectPlain from "./fixtures/select-plain.svelte";

const docEl = document.documentElement;

const trigger = () => page.getByRole("combobox");
const option = (name: string) => page.getByRole("option", { name, exact: true });
const positioner = () => page.getByTestId("positioner").element() as HTMLElement;

const createRect = (left: number, top: number, width: number, height: number) => ({
	x: left,
	y: top,
	left,
	top,
	width,
	height,
	right: left + width,
	bottom: top + height,
	toJSON: () => ({}),
});

const restores: (() => void)[] = [];
afterEach(() => {
	while (restores.length > 0) {
		restores.pop()!();
	}
});

/**
 * Gives `target` an own `property` of `value` until the test ends. A fixture's attachment may stub
 * again as the test's tree unmounts, past where a test hook could be added.
 */
function stubProperty(target: object, property: string, value: unknown) {
	const descriptor = Object.getOwnPropertyDescriptor(target, property);
	Object.defineProperty(target, property, { value, configurable: true });
	restores.push(() => {
		if (descriptor) {
			Object.defineProperty(target, property, descriptor);
		} else {
			delete (target as Record<string, unknown>)[property];
		}
	});
}

/** Zooms the page to `zoom` until the test ends. */
function zoomPage(zoom: string) {
	const previousZoom = docEl.style.zoom;
	docEl.style.zoom = zoom;
	onTestFinished(() => {
		docEl.style.zoom = previousZoom;
	});
}

/** An element's props that run `apply` on it once it is in the document. */
const stub = (apply: (node: HTMLElement) => void) => ({ [createAttachmentKey()]: apply });

/**
 * The scroller's geometry is stubbed: no real scroll moves it, so its `scroll` event, which doesn't
 * bubble, is dispatched.
 */
function scroll(element: Element) {
	dispatch(element, new Event("scroll"));
}

describe("Select.Popup", () => {
	describe("aligned with the trigger", () => {
		it("stays aligned at browser zoom", async () => {
			zoomPage("0.9");
			await render(SelectDemo, {
				style: "padding-top: 100px; padding-left: 10px",
				open: true,
				rootProps: { defaultValue: "css-modules" },
				triggerProps: { style: "width: 108px; height: 30px" },
				popupProps: { style: "max-height: none" },
				items: [
					{ value: "css-modules", label: "CSS Modules" },
					{ value: "tailwind-v4", label: "Tailwind v4" },
				],
			});

			await expect.element(page.getByTestId("positioner")).toHaveAttribute("data-side", "none");
		});

		it("keeps the selected item's text level with the value after reopening", async () => {
			const centerY = (rect: DOMRect) => rect.top + rect.height / 2;
			const itemStyle = "padding: 8px 16px 8px 10px; font-size: 14px; line-height: 16px";
			await render(SelectDemo, {
				style: "margin-left: 100px; min-height: 600px; padding-top: 96px",
				triggerProps: {
					style:
						"box-sizing: border-box; width: 176px; height: 40px; display: flex; align-items: center; justify-content: flex-start; padding-inline-start: 14px",
				},
				valueProps: { "data-testid": "value" },
				placeholder: "Select produce",
				popupProps: { style: "width: 220px; max-height: none" },
				listProps: { style: "padding-block: 4px; overflow-y: auto" },
				groupLabelProps: {
					style: "padding: 8px 16px 4px 30px; font-size: 11px; line-height: 16px",
				},
				itemProps: { style: itemStyle },
				groups: [
					{
						label: "Fruits",
						items: [
							{ value: "apple", label: "Apple" },
							{ value: "banana", label: "Banana" },
						],
					},
				],
			});

			/** Waits for the popup to be aligned with `name`'s text level with the trigger's value. */
			async function expectItemAligned(name: string) {
				await expect.element(page.getByTestId("positioner")).toHaveAttribute("data-side", "none");
				const value = page.getByTestId("value").element();
				const itemText = option(name).element().firstElementChild!;
				await expect
					.poll(() =>
						Math.abs(
							centerY(value.getBoundingClientRect()) - centerY(itemText.getBoundingClientRect()),
						),
					)
					.toBeLessThan(1);
			}

			await userEvent.click(trigger());
			await expectItemAligned("Apple");

			await userEvent.keyboard("{Escape}");
			await expect.element(trigger()).toHaveAttribute("aria-expanded", "false");

			await userEvent.click(trigger());
			await expectItemAligned("Apple");

			await userEvent.click(option("Banana"));
			await expect.element(trigger()).toHaveAttribute("aria-expanded", "false");

			await userEvent.click(trigger());
			await expectItemAligned("Banana");
		});

		describe("on a scrolled page", () => {
			/** Scrolls the page so the trigger is `top` pixels below the viewport's top. */
			async function renderScrolled(top: number) {
				await render(SelectDemo, {
					style: "padding-block: 1500px",
					value: "banana",
					valueProps: { "data-testid": "value" },
					popupProps: { style: "max-height: none" },
				});
				window.scrollTo(0, window.scrollY + trigger().element().getBoundingClientRect().top - top);
				onTestFinished(() => window.scrollTo(0, 0));
				expect(window.scrollY).toBeGreaterThan(1000);
			}

			it("opens and reopens with the selected item's text over the value", async () => {
				await renderScrolled(200);

				for (let opening = 0; opening < 2; opening++) {
					await userEvent.click(trigger());
					await expect.element(page.getByTestId("positioner")).toHaveAttribute("data-side", "none");
					await expect
						.poll(() => {
							const text = option("Banana").element().firstElementChild!.getBoundingClientRect();
							const value = page.getByTestId("value").element().getBoundingClientRect();
							return Math.abs(text.top + text.height / 2 - value.top - value.height / 2);
						})
						.toBeLessThan(1);

					await userEvent.keyboard("{Escape}");
					await expect.element(trigger()).toHaveAttribute("aria-expanded", "false");
				}
			});

			it("opens beside a trigger too near the viewport's edge to align with", async () => {
				await renderScrolled(2);

				await userEvent.click(trigger());

				await expect.element(page.getByTestId("positioner")).toHaveAttribute("data-side", "bottom");
				await expect.poll(() => getComputedStyle(positioner()).position).toBe("absolute");
				await expect
					.poll(() =>
						Math.abs(
							positioner().getBoundingClientRect().top -
								trigger().element().getBoundingClientRect().bottom,
						),
					)
					.toBeLessThan(1);
			});
		});

		it("keeps growing as its list scrolls at browser zoom once it fills the available height", async () => {
			zoomPage("0.9");
			await render(SelectDemo, {
				style: "padding-top: 100px; padding-left: 10px",
				open: true,
				rootProps: { defaultValue: "item-1" },
				triggerProps: { style: "width: 108px; height: 30px" },
				popupProps: { style: "max-height: 225.538px" },
				listProps: {},
				items: [
					{ value: "item-1", label: "Item 1" },
					{ value: "item-2", label: "Item 2" },
				],
			});
			await expect.element(page.getByTestId("positioner")).toHaveAttribute("data-side", "none");
			const list = page.getByTestId("list").element() as HTMLElement;
			let scrollTop = 0;
			stubProperty(positioner(), "getBoundingClientRect", () => createRect(10, 0, 108, 202.984375));
			Object.defineProperty(list, "scrollTop", {
				configurable: true,
				get: () => scrollTop,
				set: (value: number) => {
					scrollTop = value;
				},
			});
			stubProperty(list, "scrollHeight", 598);
			stubProperty(list, "clientHeight", 226);

			positioner().style.height = "225.538px";
			positioner().style.bottom = "0px";
			list.scrollTop = 14;
			scroll(list);

			await expect.poll(() => positioner().style.height).toBe("226px");
			expect(scrollTop).toBe(14);
		});

		describe("in a stubbed viewport", () => {
			/** A plain select open on item 1, its trigger, positioner and popup sizes stubbed. */
			function stubbed(popupStyle?: string) {
				stubProperty(docEl, "clientHeight", 646);
				stubProperty(docEl, "clientWidth", 300);
				return render(SelectPlain, {
					open: true,
					defaultValue: "1",
					triggerProps: stub((node) => {
						stubProperty(node, "offsetWidth", 80);
						stubProperty(node, "offsetHeight", 30);
						stubProperty(node, "getBoundingClientRect", () =>
							createRect(10, 170.3793487548828, 80, 30),
						);
					}),
					positionerProps: stub((node) => {
						stubProperty(node, "getBoundingClientRect", () =>
							createRect(10, 0, 108, 63.96739196777344),
						);
					}),
					popupProps: {
						style: popupStyle,
						...stub((node) => {
							stubProperty(node, "scrollHeight", 64);
							stubProperty(node, "clientHeight", 63);
						}),
					},
					items: [
						{ value: "1", text: "Item 1" },
						{ value: "2", text: "Item 2" },
					],
				});
			}

			it("places a short popup from its top when its scroll range is 1px off", async () => {
				await stubbed();

				// The side and the insets together, so they come from one placement.
				await expect
					.poll(() => ({
						side: positioner().getAttribute("data-side"),
						hasTop: positioner().style.top !== "",
						bottom: positioner().style.bottom,
					}))
					.toEqual({ side: "none", hasTop: true, bottom: "" });
			});

			it("stays aligned when its aligned height is a fraction below its min-height", async () => {
				await stubbed("min-height: 65px");

				await expect.element(page.getByTestId("positioner")).toHaveAttribute("data-side", "none");
			});
		});

		it("leaves the positioner's size alone when the list scrolls before the popup is placed", async () => {
			await render(SelectPlain, {
				defaultValue: "a",
				portal: false,
				listProps: stub((node) => {
					stubProperty(node, "scrollTop", 100);
					stubProperty(node, "scrollHeight", 400);
					stubProperty(node, "clientHeight", 200);
				}),
				scrollArrows: true,
				items: [
					{ value: "a", text: "a" },
					{ value: "b", text: "b" },
				],
			});
			const before = {
				height: positioner().style.height,
				top: positioner().style.top,
				bottom: positioner().style.bottom,
			};

			// A closed popup has never been measured: a stray scroll changes nothing.
			scroll(page.getByTestId("list").element());

			expect({
				height: positioner().style.height,
				top: positioner().style.top,
				bottom: positioner().style.bottom,
			}).toEqual(before);
			await expect.element(page.getByTestId("scroll-up")).not.toHaveAttribute("data-visible");
		});
	});

	describe("as its list scrolls while aligned with the trigger", () => {
		/** Opens the select of stubbed geometry, aligned with the trigger, in a stubbed viewport. */
		async function setup(options: {
			viewportHeight: number;
			triggerTop: number;
			positionerHeight: number;
			listScrollHeight: number;
			listClientHeight: number;
			selectedTextTop?: number;
			popupMaxHeight?: string;
			uncontrolledOpen?: boolean;
			popupScroller?: boolean;
		}) {
			const { viewportHeight, ...props } = options;
			stubProperty(docEl, "clientHeight", viewportHeight);
			stubProperty(docEl, "clientWidth", 400);
			let scrollTop = 0;
			await render(SelectAlignedGeometry, {
				...props,
				stub: stubProperty,
				scroll: {
					get: () => scrollTop,
					set: (value: number) => {
						scrollTop = value;
					},
				},
			});
			await expect.element(page.getByTestId("positioner")).toHaveAttribute("data-side", "none");
			return {
				list: page.getByTestId(props.popupScroller ? "popup" : "list").element(),
				getListScrollTop: () => scrollTop,
				setListScrollTop: (value: number) => {
					scrollTop = value;
				},
			};
		}

		const BOTTOM = {
			viewportHeight: 720,
			triggerTop: 300,
			positionerHeight: 200,
			listScrollHeight: 400,
			listClientHeight: 200,
		};
		const TOP = {
			viewportHeight: 400,
			triggerTop: 200,
			positionerHeight: 200,
			listScrollHeight: 400,
			listClientHeight: 300,
			selectedTextTop: 300,
		};

		it("anchors the popup to the viewport's bottom when the selection sits near the list's top", async () => {
			await setup(BOTTOM);

			await expect.poll(() => positioner().style.bottom).toBe("0px");
			expect(positioner().style.top).toBe("");
		});

		it("grows a bottom-anchored popup by the distance scrolled, and scrolls the list back", async () => {
			const { list, getListScrollTop, setListScrollTop } = await setup(BOTTOM);
			await expect.poll(() => positioner().style.bottom).toBe("0px");

			setListScrollTop(100);
			scroll(list);

			await expect.poll(() => positioner().style.height).toBe("300px");
			expect(getListScrollTop()).toBe(0);
		});

		it("takes a sub-pixel scroll into the popup's height", async () => {
			const { list, getListScrollTop, setListScrollTop } = await setup(BOTTOM);
			await expect.poll(() => positioner().style.bottom).toBe("0px");

			setListScrollTop(0.5);
			scroll(list);

			await expect.poll(() => positioner().style.height).toBe("200.5px");
			expect(getListScrollTop()).toBe(0);
		});

		it("leaves the popup's height alone when the list is already at the anchored edge", async () => {
			const { list, setListScrollTop } = await setup(BOTTOM);
			await expect.poll(() => positioner().style.bottom).toBe("0px");
			const heightBefore = positioner().style.height;

			setListScrollTop(0);
			scroll(list);

			await expect.poll(() => positioner().style.height).toBe(heightBefore);
		});

		it("grows a top-anchored popup as the list scrolls up, and keeps the list at its end", async () => {
			const { list, getListScrollTop, setListScrollTop } = await setup(TOP);
			await expect.poll(() => positioner().style.top).toBe("0px");
			expect(positioner().style.bottom).toBe("");

			setListScrollTop(0);
			scroll(list);

			await expect.poll(() => positioner().style.height).toBe("300px");
			expect(getListScrollTop()).toBe(100);
		});

		it("stops growing a top-anchored popup once it fills the available height", async () => {
			const { list, setListScrollTop } = await setup({ ...TOP, positionerHeight: 300 });
			await expect.poll(() => positioner().style.top).toBe("0px");

			setListScrollTop(0);
			scroll(list);
			// 300px of popup and 100px of scroll fill the 380px available.
			await expect.poll(() => positioner().style.height).toBe("380px");

			setListScrollTop(50);
			scroll(list);
			await expect.poll(() => positioner().style.height).toBe("380px");
		});

		it("leaves scrolling to the list once a top-anchored popup fills the viewport", async () => {
			const { list, getListScrollTop, setListScrollTop } = await setup({
				...TOP,
				positionerHeight: 380,
			});
			await expect.poll(() => positioner().style.top).toBe("0px");
			const heightBefore = positioner().style.height;

			setListScrollTop(100);
			scroll(list);
			await expect.poll(() => getListScrollTop()).toBe(100);
			expect(positioner().style.height).toBe(heightBefore);

			setListScrollTop(99.5);
			scroll(list);
			await expect.poll(() => positioner().style.height).toBe(heightBefore);
			expect(getListScrollTop()).toBe(99.5);
		});

		it("stops resizing a popup its max-height holds once it is fully grown", async () => {
			const { list, setListScrollTop } = await setup({ ...BOTTOM, popupMaxHeight: "100px" });
			await expect.poll(() => positioner().style.bottom).toBe("0px");
			const heightBefore = positioner().style.height;

			setListScrollTop(100);
			scroll(list);

			await expect.poll(() => positioner().style.height).toBe(heightBefore);
		});

		it("treats a zero max-height as none rather than collapsing the popup", async () => {
			const { list, setListScrollTop } = await setup({ ...BOTTOM, popupMaxHeight: "0px" });
			await expect.poll(() => positioner().style.bottom).toBe("0px");

			setListScrollTop(100);
			scroll(list);

			await expect.poll(() => positioner().style.height).toBe("300px");
		});

		it("centers the transform origin when the positioner has no height to measure", async () => {
			await setup({ ...BOTTOM, positionerHeight: 0, selectedTextTop: 100 });

			await expect.poll(() => positioner().style.bottom).toBe("0px");
			expect(
				(page.getByTestId("popup").element() as HTMLElement).style.getPropertyValue(
					"--transform-origin",
				),
			).toBe("50% 50%");
		});

		it("never sets a height of zero or less when the viewport shrinks below its margins", async () => {
			const { list, setListScrollTop } = await setup(BOTTOM);
			await expect.poll(() => positioner().style.bottom).toBe("0px");
			const heightBefore = positioner().style.height;

			stubProperty(docEl, "clientHeight", 20);
			setListScrollTop(100);
			scroll(list);

			await expect.poll(() => positioner().style.height).toBe(heightBefore);
		});

		it.skipIf(server.browser === "webkit")(
			// Only WebKit misplaces a popup in a pinch-zoomed page, so only WebKit gives up aligning.
			"stays aligned in a pinch-zoomed visual viewport",
			async () => {
				if (window.visualViewport) {
					stubProperty(window.visualViewport, "scale", 1.5);
				}
				await setup(BOTTOM);

				await expect.element(page.getByTestId("positioner")).toHaveAttribute("data-side", "none");
			},
		);

		it("ignores a scroll of the popup itself while a Select.List does the scrolling", async () => {
			const { list, setListScrollTop } = await setup(BOTTOM);
			await expect.poll(() => positioner().style.bottom).toBe("0px");
			const heightBefore = positioner().style.height;
			const popup = page.getByTestId("popup").element();
			stubProperty(popup, "scrollTop", 50);
			stubProperty(popup, "scrollHeight", 400);
			stubProperty(popup, "clientHeight", 200);

			setListScrollTop(100);
			scroll(popup);
			await expect.poll(() => positioner().style.height).toBe(heightBefore);

			scroll(list);
			await expect.poll(() => positioner().style.height).toBe("300px");
		});

		it("grows the popup when it is the scroller itself", async () => {
			const { list, getListScrollTop, setListScrollTop } = await setup({
				...BOTTOM,
				popupScroller: true,
			});
			await expect.poll(() => positioner().style.bottom).toBe("0px");

			setListScrollTop(100);
			scroll(list);

			await expect.poll(() => positioner().style.height).toBe("300px");
			expect(getListScrollTop()).toBe(0);
		});

		it("closes the popup when the window is resized", async () => {
			await setup({ ...BOTTOM, uncontrolledOpen: true });
			await expect.poll(() => positioner().style.bottom).toBe("0px");

			// The aligned geometry is measured once, so a resize makes it wrong. An event on `window`,
			// where the viewport's size is stubbed.
			dispatch(window, "resize");

			await expect.poll(() => page.getByRole("listbox").query()).toBe(null);
		});
	});
});
