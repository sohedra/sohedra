// NavigationMenu.Trigger: its state attributes, how keys open it and where focus stays, and how the
// positioner takes the size of the content a trigger shows as the pointer or keys switch triggers.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { nextFrame, settle } from "../../kit/kit-frames.js";
import { fakeHover, fakeLeave } from "../../kit/kit-hover.js";
import { focusVisibly } from "../../kit/kit-keyboard.js";
import NavigationMenuDemo from "./fixtures/navigation-menu-demo.svelte";
import NavigationMenuTriggerCases from "./fixtures/navigation-menu-trigger-cases.svelte";

type Calls = Array<[property: string, value: string, priority?: string]>;

function getPopupWidthCalls(calls: Calls) {
	return calls.filter((call) => call[0] === "--popup-width").map((call) => call[1]);
}

function getPositionerWidthCalls(calls: Calls) {
	return calls.filter((call) => call[0] === "--positioner-width").map((call) => call[1]);
}

function positionerVar(positioner: HTMLElement | SVGElement, name: string) {
	return parseInt(getComputedStyle(positioner).getPropertyValue(name), 10);
}

describe("NavigationMenu.Trigger", () => {
	it("applies the data-disabled style hook only when disabled", async () => {
		await render(NavigationMenuTriggerCases, { variant: "disabled" });
		const trigger = page.getByTestId("trigger").element();
		expect(trigger).toHaveAttribute("data-disabled", "");

		dispatch(page.getByText("enable", { exact: true }), "click");
		expect(trigger).not.toHaveAttribute("data-disabled");
	});

	it("points aria-controls at the popup only while its item is open", async () => {
		await render(NavigationMenuDemo);
		const trigger1 = page.getByTestId("trigger-1").element();
		const trigger2 = page.getByTestId("trigger-2").element();
		expect(trigger1).not.toHaveAttribute("aria-controls");

		dispatch(trigger1, "click");
		const popup = await vi.waitFor(() => page.getByTestId("popup-root").element());

		expect(popup.id).not.toBe("");
		expect(trigger1).toHaveAttribute("aria-controls", popup.id);
		expect(trigger2).not.toHaveAttribute("aria-controls");
	});

	it("opens a vertical menu with the mirrored arrow key in RTL mode", async () => {
		await render(NavigationMenuTriggerCases, {
			variant: "overview",
			orientation: "vertical",
			direction: "rtl",
		});

		const trigger = page.getByRole("button", { name: "Overview" }).element();
		focusVisibly(trigger);

		await userEvent.keyboard("{ArrowLeft}");

		await vi.waitFor(() => {
			expect(page.getByRole("link", { name: "Quick Start" }).element()).toBeVisible();
		});
	});

	it.each([
		["ArrowDown", "{ArrowDown}"],
		["Enter", "{Enter}"],
		["Space", " "],
	])("keeps focus on the trigger when opened with %s", async (_keyName, key) => {
		await render(NavigationMenuTriggerCases, { variant: "overview" });

		const trigger = page.getByRole("button", { name: "Overview" }).element();
		focusVisibly(trigger);

		await userEvent.keyboard(key);

		await vi.waitFor(() => {
			expect(page.getByRole("link", { name: "Quick Start" }).element()).toBeVisible();
		});
		await nextFrame();

		expect(trigger).toHaveFocus();
	});

	it("handles focus and positioner height", async () => {
		await render(NavigationMenuTriggerCases, { variant: "handbook" });

		const overviewButton = page.getByRole("button", { name: "Overview" }).element();
		focusVisibly(overviewButton);

		await settle();

		await userEvent.keyboard("{ArrowDown}");
		await settle();

		const positioner = page.getByTestId("positioner").element();
		await vi.waitFor(() => {
			expect(Math.abs(positionerVar(positioner, "--positioner-height") - 18)).toBeLessThanOrEqual(
				1,
			);
		});

		const overviewLink = page.getByRole("link", { name: "Quick Start" }).element();
		await vi.waitFor(() => {
			expect(overviewButton).toHaveFocus();
		});

		await userEvent.tab();

		await vi.waitFor(() => {
			expect(overviewLink).toHaveFocus();
		});

		await userEvent.tab({ shift: true });

		await vi.waitFor(() => {
			expect(overviewButton).toHaveFocus();
		});

		await userEvent.keyboard("{ArrowRight}");
		const handbookButton = page.getByRole("button", { name: "Handbook" }).element();
		await vi.waitFor(() => {
			expect(handbookButton).toHaveFocus();
		});

		await userEvent.keyboard("{ArrowDown}");
		await settle();

		await vi.waitFor(() => {
			expect(Math.abs(positionerVar(positioner, "--positioner-height") - 36)).toBeLessThanOrEqual(
				1,
			);
		});

		const handbookLink = page.getByRole("link", { name: "Styling Sohedra components" }).element();
		await vi.waitFor(() => {
			expect(handbookButton).toHaveFocus();
		});

		await userEvent.tab();

		await vi.waitFor(() => {
			expect(handbookLink).toHaveFocus();
		});

		await userEvent.tab({ shift: true });
		await vi.waitFor(() => {
			expect(handbookButton).toHaveFocus();
		});

		await userEvent.keyboard("{ArrowLeft}");
		await vi.waitFor(() => {
			expect(overviewButton).toHaveFocus();
		});

		await userEvent.keyboard("{ArrowDown}");
		await settle();
		await vi.waitFor(() => {
			expect(Math.abs(positionerVar(positioner, "--positioner-height") - 18)).toBeLessThanOrEqual(
				1,
			);
		});
		await vi.waitFor(() => {
			expect(overviewButton).toHaveFocus();
		});
	});

	it("handles positioner width correctly", async () => {
		await render(NavigationMenuTriggerCases, { variant: "no-content" });

		const noContentButton = page.getByRole("button", { name: "noContent" }).element();
		const withContentButton = page.getByRole("button", { name: "withContent" }).element();

		await userEvent.hover(withContentButton);
		// The open menu's pointer lock keeps the real pointer from the sibling triggers: its events are sent.
		fakeHover(noContentButton);
		fakeHover(withContentButton);

		await vi.waitFor(() => {
			const handbookLink = page.getByRole("link", { name: "Styling Sohedra components" }).element();
			expect(handbookLink).toBeVisible();
		});

		const positioner = await vi.waitFor(() => page.getByTestId("positioner").element());
		const expected = page
			.getByRole("link", { name: "Styling Sohedra components" })
			.element()
			.getBoundingClientRect().width;

		// The original's 183px is the link's width in its test fonts: the positioner takes the content's.
		await vi.waitFor(() => {
			expect(
				Math.abs(positionerVar(positioner, "--positioner-width") - expected),
			).toBeLessThanOrEqual(1);
		});
	});

	it("repositions the positioner when switching triggers via hover", async () => {
		await render(NavigationMenuTriggerCases, { variant: "switch" });

		const overviewButton = page.getByRole("button", { name: "Overview" }).element();
		const handbookButton = page.getByRole("button", { name: "Handbook" }).element();

		// Both hovers are sent, as the original's: a real pointer left on the first trigger would
		// enter it again when the second one's pointer block lifts.
		fakeHover(overviewButton);
		await vi.waitFor(() => {
			expect(page.getByRole("link", { name: "Overview Link" }).element()).toBeVisible();
		});

		const positioner = page.getByTestId("positioner").element();
		const firstLeft = positioner.getBoundingClientRect().left;

		fakeHover(handbookButton);
		await vi.waitFor(() => {
			expect(page.getByRole("link", { name: "Handbook Link" }).element()).toBeVisible();
		});

		await vi.waitFor(() => {
			const secondLeft = positioner.getBoundingClientRect().left;
			expect(Math.abs(secondLeft - firstLeft)).toBeGreaterThan(20);
		});
	});

	it("does not let a previously hovered trigger reapply popup sizes after a later switch", async () => {
		await render(NavigationMenuTriggerCases, { variant: "rapid" });

		// Both hovers are sent, as the original's: a real hover can outlast the popup's fixed-size
		// frames, and a real pointer left on Product enters it again when the block lifts.
		fakeHover(page.getByRole("button", { name: "Product" }).element());

		const popupRoot = await vi.waitFor(() => page.getByTestId("popup-root").element());
		const setPropertySpy = vi.spyOn(popupRoot.style, "setProperty");
		const getWidthCallsSince = (startIndex = 0) =>
			getPopupWidthCalls(setPropertySpy.mock.calls.slice(startIndex) as Calls);

		await vi.waitFor(() => {
			expect(popupRoot.style.getPropertyValue("--popup-width")).toBe("700px");
		});

		const callsBeforeSolutionsHover = setPropertySpy.mock.calls.length;

		fakeHover(page.getByRole("button", { name: "Solutions" }).element());

		await vi.waitFor(() => {
			expect(page.getByText("Solutions panel", { exact: true }).element()).toBeVisible();
		});

		await vi.waitFor(() => {
			expect(getWidthCallsSince(callsBeforeSolutionsHover)).toContain("500px");
		});

		await vi.waitFor(() => {
			expect(popupRoot.style.getPropertyValue("--popup-width")).toBe("auto");
		});

		// Once the switch has settled, Product's stale size must not have been applied after Solutions'.
		const popupWidthCallsAfterSwitch = getWidthCallsSince(callsBeforeSolutionsHover);
		const solutionsWidthIndex = popupWidthCallsAfterSwitch.indexOf("500px");
		expect(popupWidthCallsAfterSwitch.slice(solutionsWidthIndex + 1)).not.toContain("700px");

		setPropertySpy.mockRestore();
	});

	it("does not let interrupted mutation resizing reapply popup sizes after a later switch", async () => {
		await render(NavigationMenuTriggerCases, { variant: "rapid" });

		// Both hovers are sent, as the original's: a real hover can outlast the popup's fixed-size
		// frames, and a real pointer left on Product enters it again when the block lifts.
		fakeHover(page.getByRole("button", { name: "Product" }).element());

		const popupRoot = await vi.waitFor(() => page.getByTestId("popup-root").element());
		const positioner = popupRoot.parentElement as HTMLElement;
		const setPositionerPropertySpy = vi.spyOn(positioner.style, "setProperty");
		const getPositionerWidthCallsSince = (startIndex = 0) =>
			getPositionerWidthCalls(setPositionerPropertySpy.mock.calls.slice(startIndex) as Calls);

		await vi.waitFor(() => {
			expect(popupRoot.style.getPropertyValue("--popup-width")).toBe("700px");
		});

		let popupWidth = 700;
		let popupHeight = 420;

		Object.defineProperty(popupRoot, "offsetWidth", { configurable: true, get: () => popupWidth });
		Object.defineProperty(popupRoot, "offsetHeight", {
			configurable: true,
			get: () => popupHeight,
		});

		popupRoot.style.setProperty("--popup-width", "700px");
		popupRoot.style.setProperty("--popup-height", "420px");

		popupWidth = 760;
		popupHeight = 460;
		await userEvent.click(page.getByRole("button", { name: "Expand Product" }).element());

		await vi.waitFor(() => {
			expect(
				setPositionerPropertySpy.mock.calls.some(
					(call) => call[0] === "--positioner-width" && call[1] === "760px",
				),
			).toBe(true);
		});

		popupWidth = 500;
		popupHeight = 320;
		const callsBeforeSolutionsHover = setPositionerPropertySpy.mock.calls.length;

		fakeHover(page.getByRole("button", { name: "Solutions" }).element());

		await vi.waitFor(() => {
			expect(page.getByText("Solutions panel", { exact: true }).element()).toBeVisible();
		});

		await vi.waitFor(() => {
			expect(getPositionerWidthCallsSince(callsBeforeSolutionsHover)).toContain("500px");
		});

		await vi.waitFor(() => {
			expect(positioner.style.getPropertyValue("--positioner-width")).toBe("500px");
		});

		// Once the switch has settled, the interrupted 760px resize must not have been applied after
		// Solutions' size.
		const positionerWidthCallsAfterSwitch = getPositionerWidthCallsSince(callsBeforeSolutionsHover);
		const solutionsWidthIndex = positionerWidthCallsAfterSwitch.indexOf("500px");
		expect(positionerWidthCallsAfterSwitch.slice(solutionsWidthIndex + 1)).not.toContain("760px");

		setPositionerPropertySpy.mockRestore();
	});

	it("releases the pointer-events lock on the list when the open trigger unmounts", async () => {
		const screen = await render(NavigationMenuTriggerCases, { variant: "drops-trigger" });

		const list = page.getByTestId("list").element();
		const triggerA = page.getByRole("button", { name: "A" }).element();

		await userEvent.hover(triggerA);
		await vi.waitFor(() => {
			expect(page.getByRole("link", { name: "A link" }).element()).toBeVisible();
		});
		await vi.waitFor(() => {
			expect(list.style.pointerEvents).toBe("none");
		});

		// Drop A's trigger and close the menu in one update, while the pointer is still on the
		// trigger, so none of the trigger-scoped release paths run before the trigger unmounts.
		screen.component.navigate();

		await settle();

		await vi.waitFor(() => {
			expect(list.style.pointerEvents).toBe("");
		});
	});

	it("releases the pointer-events lock when the pointer sweeps across a trigger without the menu opening", async () => {
		await render(NavigationMenuTriggerCases, { variant: "sweep" });

		const list = page.getByTestId("list").element();
		const triggerA = page.getByRole("button", { name: "A" }).element();

		// A sweep that leaves before the rest delay (sent: a real one can outlast it). `mouseenter`
		// applies the pointer-events lock on the list eagerly: the kept-mounted Portal's floating
		// element exists while closed.
		fakeHover(triggerA);
		fakeLeave(triggerA);

		await vi.waitFor(() => {
			expect(list.style.pointerEvents).toBe("");
		});
		expect(page.getByRole("link", { name: "A link" }).query()).toBe(null);
	});
});
