// Drawer.Popup: its id, its initial focus, the keys it keeps, its snap point offset, the height and
// state it reports to the drawer it is nested in, and the height a nested drawer holds.

import type { Component } from "svelte";
import { describe, expect, it, vi, onTestFinished } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type { DrawerPopupState } from "#lib/components/drawer/drawer-types.js";
import { Drawer } from "#lib/components/drawer/index.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { setupSwipeTestEnv, simulateTimedDownSwipe } from "../../kit/kit-swipe.js";
import DrawerDemoTree from "./fixtures/drawer-demo-tree.svelte";
import DrawerDemo from "./fixtures/drawer-demo.svelte";
import DrawerNestedDrawers from "./fixtures/drawer-nested-drawers.svelte";
import DrawerPopupCase from "./fixtures/drawer-popup-case.svelte";
import DrawerWrapperViewport from "./fixtures/drawer-wrapper-viewport.svelte";

const nestedDrawers = (element: HTMLElement) => element.style.getPropertyValue("--nested-drawers");

/** The drawer entry, where the server finds each part. */
const DRAWER = new URL("../../../src/components/drawer/index.ts", import.meta.url).href;

/**
 * Drawer.Popup as the conformance suite sees it: in a kept-mounted Portal > Viewport of a non-modal Root whose `open` the state props set. The
 * Portal renders after mount only, so the server leaves it out.
 */
const popupSetup: ConformanceSetup<DrawerPopupState> = {
	part: Drawer.Popup as Component<Record<string, unknown>>,
	wrapper: DrawerWrapperViewport as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: DRAWER, name: "Drawer.Popup" },
		wrapper: {
			url: new URL("./fixtures/drawer-wrapper-viewport.svelte", import.meta.url).href,
			name: "default",
		},
	},
	state: {
		attribute: "data-open",
		on: { open: true },
		off: { open: false },
		isOn: (state) => state.open,
	},
	clientOnly: true,
	axe: { props: { "aria-label": "Drawer" } },
};

describeConformance("Drawer.Popup", () => popupSetup);

describe("Drawer.Popup", () => {
	describe("prop: id", () => {
		it("sets a custom id that the trigger controls", async () => {
			await render(DrawerDemo, { popupProps: { id: "custom-popup" } });

			await userEvent.click(page.getByRole("button", { name: "Open" }));

			await expect.element(page.getByRole("dialog")).toHaveAttribute("id", "custom-popup");
			await expect
				.element(page.getByRole("button", { name: "Open", includeHidden: true }))
				.toHaveAttribute("aria-controls", "custom-popup");
		});

		it("keeps the generated id the trigger controls when it is undefined", async () => {
			await render(DrawerDemo, { popupProps: { id: undefined } });

			await userEvent.click(page.getByRole("button", { name: "Open" }));
			const popup = page.getByRole("dialog");
			await expect.element(popup).toHaveAttribute("id");
			const id = popup.element().id;
			expect(id).not.toBe("");
			await expect
				.element(page.getByRole("button", { name: "Open", includeHidden: true }))
				.toHaveAttribute("aria-controls", id);
		});
	});

	it("warns in development when not rendered within a viewport", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
		try {
			await render(DrawerPopupCase, { variant: "no-viewport" });
			await vi.waitFor(() =>
				expect(errorSpy).toHaveBeenCalledWith(
					"Sohedra: <Drawer.Popup> expected to be rendered within <Drawer.Viewport>. " +
						"Omitting the viewport disables drawer swipe handling and touch scroll locking. " +
						"Wrap <Drawer.Popup> in <Drawer.Viewport>.",
				),
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it("defaults initial focus to the popup element", async () => {
		await render(DrawerPopupCase, { variant: "focus" });
		(page.getByRole("button", { name: "Open", exact: true }).element() as HTMLElement).click();
		await settle();
		await vi.waitFor(() => expect(page.getByTestId("popup").element()).toHaveFocus());
		expect(page.getByTestId("popup-input").element()).not.toHaveFocus();
	});

	it("leaves focus on the trigger when initial focus is disabled", async () => {
		await render(DrawerPopupCase, {
			variant: "focus",
			popupProps: { initialFocus: false },
		});
		const trigger = page.getByRole("button", { name: "Open", exact: true }).element();
		await userEvent.click(trigger);
		await vi.waitFor(() => expect(page.getByRole("dialog").element()).toBeVisible());
		expect(trigger).toHaveFocus();
	});

	it("stops composite navigation keys from escaping the popup", async () => {
		const onWrapperKeyDown = vi.fn();
		await render(DrawerPopupCase, { variant: "keys", onWrapperKeyDown });
		const field = page.getByRole("textbox", { name: "Field", exact: true }).element();
		field.focus();
		dispatch(field, "keydown", { key: "ArrowDown" });
		expect(onWrapperKeyDown).not.toHaveBeenCalled();
		dispatch(field, "keydown", { key: "a" });
		expect(onWrapperKeyDown).toHaveBeenCalled();
	});

	it("applies a negative snap point offset to upward drawers", async () => {
		await render(DrawerDemoTree, {
			rootProps: {
				defaultSnapPoint: "100px",
				modal: false,
				snapPoints: ["100px", "300px"],
				swipeDirection: "up",
			},
			viewportStyle: "height: 400px",
			popupStyle: "height: 300px",
		});
		const popup = page.getByTestId("popup").element();
		await vi.waitFor(() =>
			expect(popup.style.getPropertyValue("--drawer-snap-point-offset")).toBe("-200px"),
		);
		expect(popup).toHaveAttribute("data-swipe-direction", "up");
	});

	it("includes border size in frontmost height CSS variable for nested drawers", async () => {
		await render(DrawerNestedDrawers, { variant: "bordered" });
		const parentPopup = page.getByTestId("parent-popup").element() as HTMLElement;
		const childPopup = page.getByTestId("child-popup").element() as HTMLElement;
		await vi.waitFor(() =>
			expect(parentPopup.style.getPropertyValue("--drawer-frontmost-height")).toBe(
				`${childPopup.offsetHeight}px`,
			),
		);
		expect(childPopup.offsetHeight).toBeGreaterThan(childPopup.scrollHeight);
	});

	it("reads the most recently opened sibling nested drawer's height, then the one still open", async () => {
		const screen = await render(DrawerNestedDrawers, { variant: "siblings" });
		const parentPopup = page.getByTestId("parent-popup").element() as HTMLElement;
		const frontmost = () => parentPopup.style.getPropertyValue("--drawer-frontmost-height");

		await screen.rerender({ variant: "siblings", openFirst: true });
		await vi.waitFor(() => expect(frontmost()).toBe("100px"));

		await screen.rerender({ variant: "siblings", openFirst: true, openSecond: true });
		await vi.waitFor(() => expect(frontmost()).toBe("60px"));

		await screen.rerender({ variant: "siblings", openFirst: true, openSecond: false });
		await vi.waitFor(() => expect(frontmost()).toBe("100px"));
	});

	it("keeps the parent nested state when a closed handle-backed nested drawer mounts", async () => {
		await render(DrawerNestedDrawers, { variant: "open-and-handle" });
		const parentPopup = page.getByTestId("parent-popup").element() as HTMLElement;
		await vi.waitFor(() => expect(parentPopup).toHaveAttribute("data-nested-drawer-open"));
		expect(nestedDrawers(parentPopup)).toBe("1");
	});

	it.each([
		["dialogs", "dialog", "Open dialog"],
		["alert dialogs", "alert-dialog", "Open alert dialog"],
	] as const)(
		"does not treat %s inside nested drawers as nested drawers",
		async (_name, variant, button) => {
			await render(DrawerNestedDrawers, { variant });
			const parentPopup = page.getByTestId("parent-popup").element() as HTMLElement;
			const childPopup = page.getByTestId("child-popup").element() as HTMLElement;
			const observed = [nestedDrawers(parentPopup)];
			const observer = new MutationObserver(() => observed.push(nestedDrawers(parentPopup)));
			observer.observe(parentPopup, { attributeFilter: ["style"], attributes: true });

			await vi.waitFor(() => expect(nestedDrawers(parentPopup)).toBe("1"));
			expect(nestedDrawers(childPopup)).toBe("0");
			expect(childPopup).not.toHaveAttribute("data-nested-drawer-open");

			(page.getByRole("button", { name: button }).element() as HTMLElement).click();
			await settle();
			await vi.waitFor(() => expect(page.getByTestId("dialog-popup").element()).toBeVisible());
			await vi.waitFor(() => expect(nestedDrawers(parentPopup)).toBe("1"));
			expect(nestedDrawers(childPopup)).toBe("0");
			expect(childPopup).not.toHaveAttribute("data-nested-drawer-open");
			observer.disconnect();
			expect(observed).not.toContain("2");
		},
	);

	it("clears parent nested drawer state as soon as a nested drawer closes", async () => {
		await render(DrawerNestedDrawers, { variant: "keep-mounted" });
		const parentPopup = page.getByTestId("parent-popup").element() as HTMLElement;
		const childPopup = page.getByTestId("child-popup").element() as HTMLElement;
		expect(nestedDrawers(parentPopup)).toBe("0");
		expect(parentPopup).not.toHaveAttribute("data-nested-drawer-open");

		(
			page.getByRole("button", { name: "Open nested drawer", exact: true }).element() as HTMLElement
		).click();
		await settle();
		await vi.waitFor(() => expect(nestedDrawers(parentPopup)).toBe("1"));
		expect(parentPopup).toHaveAttribute("data-nested-drawer-open", "");

		(
			page
				.getByRole("button", { name: "Close nested drawer", exact: true })
				.element() as HTMLElement
		).click();
		await settle();
		expect(childPopup).toBeInTheDocument();
		expect(nestedDrawers(parentPopup)).toBe("0");
		expect(parentPopup).not.toHaveAttribute("data-nested-drawer-open");
	});

	it("clears parent nested drawer state when a nested drawer starts closing before unmount", async () => {
		const style = document.createElement("style");
		style.textContent = `
			@keyframes test-drawer-exit { to { opacity: 0; } }
			.animation-test-child-popup[data-ending-style] { animation: test-drawer-exit 100ms; }
		`;
		document.head.append(style);
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
		onTestFinished(() => {
			style.remove();
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
		});
		await render(DrawerNestedDrawers, { variant: "animated" });
		const parentPopup = page.getByTestId("parent-popup").element() as HTMLElement;
		await vi.waitFor(() => expect(nestedDrawers(parentPopup)).toBe("1"));
		expect(parentPopup).toHaveAttribute("data-nested-drawer-open", "");

		(
			page
				.getByRole("button", { name: "Close nested drawer", exact: true })
				.element() as HTMLElement
		).click();
		await settle();
		await vi.waitFor(() =>
			expect(page.getByTestId("child-popup").element()).toHaveAttribute("data-ending-style"),
		);
		expect(nestedDrawers(parentPopup)).toBe("0");
		expect(parentPopup).not.toHaveAttribute("data-nested-drawer-open");
		await vi.waitFor(() =>
			expect(page.getByTestId("child-popup").query() as HTMLElement | null).toBe(null),
		);
	});

	it("does not throw when a popup render function produces no element", async () => {
		await expect(render(DrawerPopupCase, { variant: "empty-render" })).resolves.toBeDefined();
	});

	describe("nested height", () => {
		const HEIGHT_STYLE = `
			.animation-test-parent-popup {
				height: var(--drawer-height, auto);
				overflow: hidden;
				transition: height 100ms linear;
			}
			.animation-test-parent-popup[data-nested-drawer-open] {
				height: var(--drawer-frontmost-height, var(--drawer-height));
			}
			.animation-test-parent-content { display: block; height: 160px; }
			.animation-test-child-content { display: block; height: 64px; }
		`;

		function addStyle(css: string) {
			const style = document.createElement("style");
			style.textContent = css;
			document.head.append(style);
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			onTestFinished(() => {
				style.remove();
				globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
			});
		}

		function recordMutations(parentPopup: HTMLElement) {
			const mutations: { hasNested: boolean; drawerHeight: string }[] = [];
			const observer = new MutationObserver(() => {
				mutations.push({
					hasNested: parentPopup.hasAttribute("data-nested-drawer-open"),
					drawerHeight: parentPopup.style.getPropertyValue("--drawer-height"),
				});
			});
			observer.observe(parentPopup, {
				attributeFilter: ["data-nested-drawer-open", "style"],
				attributes: true,
			});
			return { mutations, observer };
		}

		it("keeps a fixed height applied while a nested drawer closes", async () => {
			addStyle(`
				@keyframes test-drawer-exit { to { opacity: 0; } }
				${HEIGHT_STYLE}
				.animation-test-child-popup[data-ending-style] { animation: test-drawer-exit 100ms; }
			`);
			await render(DrawerNestedDrawers, { variant: "height" });
			const parentPopup = page.getByTestId("parent-popup").element() as HTMLElement;
			(
				page
					.getByRole("button", { name: "Open nested drawer", exact: true })
					.element() as HTMLElement
			).click();
			await settle();

			await vi.waitFor(() => expect(parentPopup).toHaveAttribute("data-nested-drawer-open", ""));
			await vi.waitFor(() =>
				expect(parentPopup.style.getPropertyValue("--drawer-height")).not.toBe(""),
			);

			const { mutations, observer } = recordMutations(parentPopup);

			(
				page
					.getByRole("button", { name: "Close nested drawer", exact: true })
					.element() as HTMLElement
			).click();
			await settle();

			await vi.waitFor(() =>
				expect(page.getByTestId("child-popup").element()).toHaveAttribute("data-ending-style"),
			);
			await vi.waitFor(() => expect(parentPopup).not.toHaveAttribute("data-nested-drawer-open"));
			await vi.waitFor(() =>
				expect(parentPopup.style.getPropertyValue("--drawer-height")).not.toBe(""),
			);
			await vi.waitFor(() =>
				expect(
					mutations.some((mutation) => !mutation.hasNested && mutation.drawerHeight !== ""),
				).toBe(true),
			);

			observer.disconnect();

			await vi.waitFor(() => expect(page.getByTestId("child-popup").query()).toBeNull());
		});

		it("restores a fixed height before nested state when reopening a nested drawer", async () => {
			addStyle(HEIGHT_STYLE);
			await render(DrawerNestedDrawers, { variant: "height" });
			const parentPopup = page.getByTestId("parent-popup").element() as HTMLElement;
			(
				page
					.getByRole("button", { name: "Open nested drawer", exact: true })
					.element() as HTMLElement
			).click();
			await settle();

			await vi.waitFor(() => expect(parentPopup).toHaveAttribute("data-nested-drawer-open", ""));

			(
				page
					.getByRole("button", { name: "Close nested drawer", exact: true })
					.element() as HTMLElement
			).click();
			await settle();

			await vi.waitFor(() => expect(parentPopup).not.toHaveAttribute("data-nested-drawer-open"));
			await vi.waitFor(() => expect(page.getByTestId("child-popup").query()).toBeNull());

			const { mutations, observer } = recordMutations(parentPopup);

			(
				page
					.getByRole("button", { name: "Open nested drawer", exact: true })
					.element() as HTMLElement
			).click();
			await settle();

			await vi.waitFor(() => expect(parentPopup).toHaveAttribute("data-nested-drawer-open", ""));
			await vi.waitFor(() =>
				expect(mutations.find((mutation) => mutation.hasNested)?.drawerHeight).not.toBe(""),
			);
			observer.disconnect();
		});
	});
});

describe("Drawer with every part", () => {
	it("opens from the trigger and closes on Escape", async () => {
		await render(DrawerDemoTree, { open: false, includeTrigger: true });
		await userEvent.click(page.getByTestId("trigger").element());
		const popup = await page.getByRole("dialog").findElement();
		expect(popup).toHaveAttribute("data-swipe-direction", "down");
		await vi.waitFor(() => expect(popup).toHaveFocus());
		await userEvent.keyboard("{Escape}");
		await vi.waitFor(() => expect(page.getByRole("dialog").query()).toBe(null));
	});

	it("dismisses on a downward swipe past half its height", async () => {
		const env = setupSwipeTestEnv();
		try {
			const onOpenChange = vi.fn();
			await render(DrawerDemoTree, {
				onOpenChange,
				viewportStyle: "position: fixed; inset: 0",
				popupStyle: "position: absolute; bottom: 0; height: 200px; width: 100%",
			});
			const popup = page.getByTestId("popup").element();
			env.pointAt(popup);
			await simulateTimedDownSwipe(
				page.getByTestId("viewport").element(),
				100,
				260,
				1000,
				1100,
				1600,
			);
			expect(onOpenChange).toHaveBeenCalledWith(
				false,
				expect.objectContaining({ reason: "swipe" }),
			);
		} finally {
			env.cleanup();
		}
	});

	it("resets the snap point when closing", async () => {
		await render(DrawerDemoTree, {
			snapPoint: 1,
			rootProps: { snapPoints: ["100px", "300px", 1] },
		});
		dispatch(page.getByTestId("close").element(), "click");
		await vi.waitFor(() =>
			expect(page.getByTestId("active-snap").element().textContent).toBe("100px"),
		);
	});
});
