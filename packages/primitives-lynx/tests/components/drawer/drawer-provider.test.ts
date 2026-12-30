import { describe, expect, it } from "vitest";

import { classesOf, drawPhone, tap } from "../../kit/kit-drawer.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

const indents = () =>
	[...classesOf("indent"), ...classesOf("background")].filter((name) => name.startsWith("ui-"));

describe("Drawer.Provider", () => {
	it("tells the app around a drawer that it is open", async () => {
		await drawPhone();
		expect(indents()).toEqual(["ui-inactive", "ui-inactive"]);
		await tap("trigger");
		expect(indents()).toEqual(["ui-active", "ui-active"]);
		await tap("close");
		expect(indents()).toEqual(["ui-inactive", "ui-inactive"]);
	});

	it("tells it until the last of several drawers has closed", async () => {
		await drawPhone({ hasSecond: true });
		await tap("trigger");
		await tap("second close");
		await later();
		expect(indents()).toEqual(["ui-active", "ui-active"]);
		await tap("close");
		expect(indents()).toEqual(["ui-inactive", "ui-inactive"]);
	});

	it("forgets an open drawer that the app takes away", async () => {
		const { api } = await drawPhone({ open: true, appliesOpen: false, leavesOnClose: true });
		expect(indents()).toEqual(["ui-active", "ui-active"]);
		api.root.close();
		await later();
		expect(indents()).toEqual(["ui-inactive", "ui-inactive"]);
	});

	it("isn't needed: without it nothing is ever indented", async () => {
		await drawPhone({ isInProvider: false });
		await tap("trigger");
		expect(indents()).toEqual(["ui-inactive", "ui-inactive"]);
	});
});
