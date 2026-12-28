import { screen, type ScreenElement } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { byId, drawPhone, tap } from "../../kit/kit-menu.js";
import { holdTimers } from "../../kit/kit-time.js";
import type { AppEntry } from "./fixtures/menu-entries.svelte";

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

const ENTRIES: readonly AppEntry[] = [
	{ kind: "section", name: "Edit", entries: [{ name: "⌫", label: "Delete" }, { name: "Copy" }] },
	{ name: "Paste", label: null, disabled: true },
	{ kind: "setting", name: "Wrap" },
	{ kind: "choice", name: "Sort", options: ["Name", "Size"], value: "Size" },
	{ kind: "submenu", name: "Recent", entries: [{ name: "notes" }] },
];

describe("Menu for a screen reader", () => {
	it("is a button while it is closed", async () => {
		await drawPhone();
		expect(stopsIn(byId("page"))).toEqual(["File [button]", "Save [button]"]);
		expect(screen.getByRole("button", { name: "File" })).toBe(byId("trigger"));
	});

	it("reads each section's label before its items, which say if they are ticked or off", async () => {
		await drawPhone({ entries: ENTRIES, defaultOpen: true });
		expect(stopsIn(byId("popup"))).toEqual([
			"Edit",
			"Delete [button]",
			"Copy [button]",
			"Paste [button,disabled]",
			"Wrap [button]",
			"Sort",
			"Name [button]",
			"Size [button,selected]",
			"Recent [button]",
		]);
	});

	it("follows a tap with what an item says", async () => {
		await drawPhone({ entries: ENTRIES, defaultOpen: true });
		await tap("Wrap");
		await tap("Name");
		expect(byId("Wrap").attribute("accessibility-traits")).toBe("button,selected");
		expect(byId("Name").attribute("accessibility-traits")).toBe("button,selected");
		expect(byId("Size").attribute("accessibility-traits")).toBe("button");
	});

	it("leaves out what covers the page", async () => {
		await drawPhone({ defaultOpen: true });
		const [cover] = byId("portal").children;
		expect(cover!.attribute("accessibility-element")).toBe(false);
	});
});
