// Popover.Positioner on Lynx: hidden until Lynx has measured the anchor and the popup, then placed
// against the anchor with its placement props, again when the page scrolls or the anchor shifts.
import { fireEvent, hostApp, render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import { openOuter } from "../../kit/kit-popover.js";
import PopoverDemo from "./fixtures/popover-demo.svelte";
import PopoverParts from "./fixtures/popover-parts.svelte";

const LOWER = { left: 24, top: 160, width: 160, height: 40 };

describe("Popover.Positioner", () => {
	it("is hidden until measured, then placed below its trigger", async () => {
		await render(PopoverDemo);
		await userEvent.tap(screen.getByTestId("outer-trigger"));
		expect(screen.getByTestId("outer-positioner")).toHaveStyle({ opacity: "0" });
		await userEvent.tap(screen.getByTestId("outer-trigger"));
		expect(await openOuter()).toHaveStyle({ opacity: "1", top: "100px" });
	});

	it.each([
		{ bar: 0, side: "below, inside the page", top: "710px" },
		{ bar: 90, side: "below, as the page starts under a bar", top: "800px" },
	])("places $side", async ({ bar, top }) => {
		await render(PopoverDemo);
		const [page, trigger] = [screen.getByTestId("page"), screen.getByTestId("outer-trigger")];
		await fireEvent.layout(page, { left: 0, top: 0, width: 390, height: 844 });
		hostApp.answer("boundingClientRect", (_, element) => {
			if (element === page) return { left: 0, top: bar, width: 390, height: 844 };
			if (element === trigger) return { left: 24, top: 670 + bar, width: 160, height: 40 };
			return { left: 0, top: 0, width: 200, height: 120 };
		});
		await userEvent.tap(trigger);
		const positioner = screen.getByTestId("outer-positioner");
		await fireEvent.layout(positioner, { left: 0, top: 0, width: 200, height: 120 });
		expect(positioner).toHaveStyle({ top });
	});

	it("follows its trigger when the page scrolls", async () => {
		await render(PopoverDemo);
		const positioner = await openOuter();
		const trigger = screen.getByTestId("outer-trigger");
		hostApp.answer("boundingClientRect", (_, element) => {
			return element === trigger
				? { left: 24, top: 10, width: 160, height: 40 }
				: { left: 0, top: 0, width: 200, height: 120 };
		});
		await userEvent.scrollTo(screen.getByTestId("page"), { y: 50 });
		expect(positioner).toHaveStyle({ top: "50px" });
	});

	it("doesn't measure again when it is reported at a new place, the same size", async () => {
		await render(PopoverDemo);
		const positioner = await openOuter();
		const measure = vi.fn();
		hostApp.answer("boundingClientRect", measure);
		await fireEvent.layout(positioner, { left: 5, top: 100, width: 200, height: 120 });
		expect(measure).not.toHaveBeenCalled();
	});

	it("passes its state to its children", async () => {
		await render(PopoverParts, { props: { align: "start" } });
		await openOuter();
		expect(screen.getByTestId("positioner-state")).toHaveTextContent("bottom start");
	});

	it("places with its side offset and alignment", async () => {
		await render(PopoverParts, { props: { sideOffset: 8, align: "start" } });
		expect(await openOuter()).toHaveStyle({ top: "108px", left: "24px" });
	});

	it("places against its anchor", async () => {
		await render(PopoverParts, { props: { anchored: true } });
		const anchor = { left: 100, top: 300, width: 100, height: 40 };
		await fireEvent.layout(screen.getByTestId("anchor"), anchor);
		expect(await openOuter()).toHaveStyle({ top: "340px" });
	});

	it("follows its anchor's layout shifts", async () => {
		await render(PopoverParts);
		const positioner = await openOuter();
		expect(positioner).toHaveStyle({ top: "100px" });
		await fireEvent.layout(screen.getByTestId("outer-trigger"), LOWER);
		expect(positioner).toHaveStyle({ top: "200px" });
	});

	it("doesn't follow its anchor's layout shifts with disableAnchorTracking", async () => {
		await render(PopoverParts, { props: { disableAnchorTracking: true } });
		const positioner = await openOuter();
		await fireEvent.layout(screen.getByTestId("outer-trigger"), LOWER);
		expect(positioner).toHaveStyle({ top: "100px" });
	});
});
