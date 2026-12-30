import type { ScreenElement } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { byId, drawPhone, tap } from "../../kit/kit-combobox.js";
import { holdTimers } from "../../kit/kit-time.js";

holdTimers();

/** What a screen reader stops at in `element`, in order: a control as one stop, else each text. */
function stopsIn(element: ScreenElement): string[] {
	if (element.style("display") === "none") return [];
	const isStop = element.attribute("accessibility-element");
	if (isStop === true) {
		const label = element.attribute("accessibility-label") as string | undefined;
		return [`${label ?? element.text} [${String(element.attribute("accessibility-traits"))}]`];
	}
	if (element.tag === "input") return [`${element.text} [field]`];
	if (element.tag === "text") return isStop === false ? [] : [element.text];
	return element.children.flatMap((child) => stopsIn(child));
}

describe("Combobox for a screen reader", () => {
	it("is a label, a field and its buttons while it is closed", async () => {
		await drawPhone({ defaultValue: "Berlin" });
		expect(stopsIn(byId("page"))).toEqual([
			"City",
			"Berlin [field]",
			"Cities [button]",
			"Clear [button]",
			"Save [button]",
		]);
	});

	it("says which items are chosen and which are off, after how many there are", async () => {
		await drawPhone({
			items: ["Ankara", "Berlin", "Bologna"],
			defaultValue: "Berlin",
			off: ["Bologna"],
			defaultOpen: true,
		});
		expect(stopsIn(byId("popup"))).toEqual([
			"Some cities",
			"Ankara [button]",
			"✓Berlin [button,selected]",
			"Bologna [button,disabled]",
		]);
	});

	it("reads each group's name before its items", async () => {
		await drawPhone({
			items: [
				{ name: "Turkey", items: ["Ankara"] },
				{ name: "Germany", items: ["Berlin"] },
			],
			defaultOpen: true,
		} as never);
		expect(stopsIn(byId("list"))).toEqual([
			"Turkey",
			"Ankara [button]",
			"Germany",
			"Berlin [button]",
		]);
	});

	it("has a button to remove each chip, and follows a choice", async () => {
		await drawPhone({ multiple: true, defaultValue: ["Berlin"], defaultOpen: true });
		expect(stopsIn(byId("chips"))).toEqual(["Berlin", "× [button]", " [field]"]);
		await tap("Athens");
		expect(byId("Athens").attribute("accessibility-traits")).toBe("button,selected");
	});

	it("keeps the reader in a modal popup, and lets it out of another", async () => {
		const exclusive = () => byId("popup").attribute("accessibility-exclusive-focus");
		const { unmount } = await drawPhone({ isInside: true, defaultOpen: true });
		expect(exclusive()).toBeUndefined();
		unmount();
		await drawPhone({ isInside: true, defaultOpen: true, modal: true });
		expect(exclusive()).toBe(true);
	});

	it("leaves out the icon and the checks", async () => {
		await drawPhone({ defaultValue: "Berlin", defaultOpen: true });
		expect(byId("icon").attribute("accessibility-element")).toBe(false);
		expect(byId("Berlin-check").attribute("accessibility-element")).toBe(false);
	});
});
