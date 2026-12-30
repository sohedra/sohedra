import { screen } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { stopsIn } from "../../kit/kit-screen.js";
import { byId, drawPhone, tap } from "../../kit/kit-select.js";
import { holdTimers } from "../../kit/kit-time.js";

holdTimers();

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
});
