import { screen, type ScreenElement } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { startTransitions } from "../../kit/kit-animations.js";
import { byId, drawPhone, goBack, tap } from "../../kit/kit-select.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

/** What a screen reader stops at in `element`, in order: a control as one stop, else each text. */
function stopsIn(element: ScreenElement): string[] {
	if (element.style("display") === "none") return [];
	const isStop = element.attribute("accessibility-element");
	if (isStop === true) {
		const label = element.attribute("accessibility-label") as string | undefined;
		return [`${label ?? element.text} [${String(element.attribute("accessibility-traits"))}]`];
	}
	if (element.tag === "text") return isStop === false ? [] : [element.text];
	return element.children.flatMap((child) => stopsIn(child));
}

const GROUPS = [
	{ name: "Warm", options: [{ value: "red", label: "Red" }] },
	{
		name: "Cold",
		options: [
			{ value: "blue", label: "Blue", name: "Light blue" },
			{ value: "green", label: "Green", disabled: true },
		],
	},
];

describe("Select for a screen reader", () => {
	it("is a label and a button with the app's name for it while it is closed", async () => {
		await drawPhone();
		expect(stopsIn(byId("page"))).toEqual(["Color", "Color [button]", "Save [button]"]);
	});

	it("reads its value as the button's name where the app gives none", async () => {
		await drawPhone({ defaultValue: "green", trigger: { "accessibility-label": undefined } });
		expect(screen.getByRole("button", { name: /^Green/ })).toBe(byId("trigger"));
	});

	it("reads each group's label before its items, which say if they are chosen or off", async () => {
		await drawPhone({ groups: GROUPS, defaultValue: "blue", defaultOpen: true });
		expect(stopsIn(byId("popup"))).toEqual([
			"Warm",
			"Red [button]",
			"Cold",
			"Light blue [button,selected]",
			"Green [button,disabled]",
		]);
	});

	it("follows a choice with what an item says", async () => {
		await drawPhone({ multiple: true, defaultOpen: true });
		await tap("Red");
		expect(byId("Red").attribute("accessibility-traits")).toBe("button,selected");
		await tap("Red");
		expect(byId("Red").attribute("accessibility-traits")).toBe("button");
	});

	it("leaves out the icon, the checks and what covers the page", async () => {
		await drawPhone({ defaultValue: "red", defaultOpen: true });
		expect(byId("icon").attribute("accessibility-element")).toBe(false);
		expect(byId("Red-check").attribute("accessibility-element")).toBe(false);
		const [cover] = byId("portal").children;
		expect(cover!.attribute("accessibility-element")).toBe(false);
	});

	it("opens and chooses with the reader's own press, which comes as a tap", async () => {
		const { phone } = await drawPhone({ groups: GROUPS });
		await tap("trigger");
		await later();
		await tap("Blue");
		await later();
		expect(byId("value").text).toBe("Blue");
		expect(phone.moves.at(-1)).toBe("reader:trigger");
	});

	it("has no stop left once the popup is gone", async () => {
		await drawPhone();
		await tap("trigger");
		startTransitions();
		await goBack();
		await later(6000);
		const layers = byId("page").parent!.children.filter((child) => child.tag === "overlay");
		expect(layers.flatMap((layer) => stopsIn(layer))).toEqual([]);
	});
});
