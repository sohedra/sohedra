import { fireEvent, hostApp, type Box } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import {
	byId,
	classesOf,
	drawPhone,
	overlayOf,
	tap,
	type,
	type ComboboxPageProps,
} from "../../kit/kit-combobox.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

const PAGE = { left: 0, top: 0, width: 390, height: 844 };
const GROUP = { left: 24, top: 300, width: 342, height: 48 };
const INPUT = { left: 40, top: 300, width: 200, height: 48 };
const TRIGGER = { left: 300, top: 300, width: 60, height: 48 };
const POPUP = { left: 0, top: 0, width: 200, height: 120 };

/** Opens the combobox on a page of 390 by 844, with its controls and its popup laid out. */
async function place(props: ComboboxPageProps = {}, boxes: { group?: Box; popup?: Box } = {}) {
	const drawn = await drawPhone(props);
	await fireEvent.layout(byId("page"), PAGE);
	if (props.hasGroup !== false) {
		await fireEvent.layout(byId("group"), boxes.group ?? GROUP);
	}
	if (!props.isInside) {
		await fireEvent.layout(byId("input"), INPUT);
	}
	await fireEvent.layout(byId("trigger"), TRIGGER);
	await fireEvent.layout(byId("save"), { left: 20, top: 500, width: 100, height: 40 });
	await tap("trigger");
	await fireEvent.layout(byId("positioner"), boxes.popup ?? POPUP);
	await later();
	return drawn;
}
/** Where the popup's top left corner is. */
const corner = () => [byId("positioner").style("left"), byId("positioner").style("top")];
const variable = (name: string) => String(byId("positioner").style(name));

describe("Combobox.Positioner", () => {
	it.each([
		{ what: "the group around the input", props: {}, at: ["24px", "348px"] },
		{ what: "the input without a group", props: { hasGroup: false }, at: ["40px", "348px"] },
		{
			what: "the trigger, with the input in the popup",
			props: { isInside: true, positioner: { align: "end" } },
			at: ["160px", "348px"],
		},
	] as const)("puts the popup below $what", async ({ props, at }) => {
		await place(props);
		expect(corner()).toEqual(at);
	});

	it("puts it against the app's own `anchor`, with its offsets", async () => {
		const { api, rerender } = await place();
		await rerender({ positioner: { anchor: api.save, sideOffset: 8, alignOffset: 4 } });
		await later();
		expect(corner()).toEqual(["24px", "548px"]);
	});

	it("gives the popup the sizes to style it by", async () => {
		await place();
		expect(variable("--anchor-width")).toBe("342px");
		expect(variable("--anchor-height")).toBe("48px");
		expect(variable("--available-height")).toBe(`${844 - 348 - 5}px`);
		expect(byId("popup").style("max-height")).toBe("var(--available-height)");
	});

	it("puts it above a group low on the page, where it stays as the search makes it small", async () => {
		await place({}, { group: { ...GROUP, top: 760 }, popup: { ...POPUP, height: 300 } });
		expect(corner()[1]).toBe("460px");
		for (const part of ["input", "group", "trigger"]) {
			expect(classesOf(part)).toContain("ui-popup-side-top");
		}
		await type("bo");
		await fireEvent.layout(byId("positioner"), { ...POPUP, height: 30 });
		await later();
		expect([corner()[1], classesOf("popup").includes("ui-side-top")]).toEqual(["730px", true]);
	});

	it("leaves it the room above the phone's keyboard", async () => {
		await drawPhone();
		await fireEvent.layout(byId("page"), PAGE);
		await fireEvent.layout(byId("group"), { ...GROUP, top: 60 });
		await hostApp.sendEvent("keyboardstatuschanged", "on", 300);
		await tap("input");
		await fireEvent.layout(byId("positioner"), { ...POPUP, height: 700 });
		await later();
		expect(variable("--available-height")).toBe(`${844 - 300 - 60 - 48 - 5}px`);
	});

	it.each([
		{ what: "the group", part: "group", props: { multiple: true }, box: GROUP },
		{ what: "an input by itself", part: "input", props: { hasGroup: false }, box: INPUT },
		{ what: "the trigger", part: "trigger", props: { isInside: true }, box: TRIGGER },
	])("follows $what as that is laid out higher", async ({ part, props, box }) => {
		await place(props);
		expect(corner()[1]).toBe("348px");
		await fireEvent.layout(byId(part), { ...box, height: 88 });
		await later();
		expect(corner()[1]).toBe("388px");
	});

	it("never puts it beside its anchor, though there is no room above or below", async () => {
		await place(
			{ isInside: true, positioner: { align: "center" } },
			{ popup: { ...POPUP, width: 40, height: 700 } },
		);
		expect(classesOf("positioner").join(" ")).toMatch(/ui-side-(bottom|top)/);
	});

	it("draws the app's backdrop once the popup has its place", async () => {
		await drawPhone({ hasBackdrop: true });
		await fireEvent.layout(byId("page"), PAGE);
		await fireEvent.layout(byId("group"), GROUP);
		await tap("trigger");
		expect(byId("backdrop").style("opacity")).toBe("0");
		await fireEvent.layout(byId("positioner"), POPUP);
		await later();
		expect(byId("backdrop").style("opacity")).toBeUndefined();
	});

	it("counts from where the page is on the screen", async () => {
		await drawPhone();
		// A native bar of 30 lies above the page.
		const boxes: Record<string, object> = {
			page: { left: 0, top: 30, width: 390, height: 800 },
			portal: { left: 0, top: 30, width: 0, height: 0 },
			group: { ...GROUP, top: 90 },
			positioner: { left: 0, top: 30, width: 342, height: 200 },
		};
		hostApp.answer(
			"boundingClientRect",
			(_, element) => boxes[String(element.attribute("data-testid"))],
		);
		await fireEvent.layout(byId("page"), { ...PAGE, height: 800 });
		await fireEvent.layout(byId("group"), { ...GROUP, top: 60 });
		await tap("input");
		await fireEvent.layout(byId("positioner"), { ...POPUP, width: 342, height: 200 });
		await later();
		expect(byId("positioner").style("top")).toBe("108px");
	});
});

describe("Combobox.Portal", () => {
	it("draws the popup in the page beside an input, where the keyboard stays above it", async () => {
		await drawPhone({ defaultOpen: true });
		expect(overlayOf("popup")).toBeNull();
		// Android scrolls a list only inside its parent's box, and the page below takes the taps beside it.
		expect(byId("portal")).toHaveStyle({ width: "100vw", "pointer-events": "none" });
		expect(byId("positioner").style("pointer-events")).toBe("auto");
		// Android would take the input's focus as it measures a group it had merged into the page.
		expect(byId("group").attribute("flatten")).toBe(false);
	});

	it("draws it in a layer of its own with the input in it", async () => {
		await drawPhone({ isInside: true, defaultOpen: true });
		expect(overlayOf("popup").tag).toBe("overlay");
	});
});
