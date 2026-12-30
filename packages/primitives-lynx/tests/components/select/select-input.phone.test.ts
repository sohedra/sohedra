import { fireEvent, hostApp } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { startPhone } from "../../kit/kit-focus.js";
import {
	byId,
	classesOf,
	drawFilterable,
	goBack,
	highlighted,
	isShown,
	items,
	search,
	searched,
	tap,
	tapOutside,
} from "../../kit/kit-select.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import { COUNTRIES } from "./fixtures/select-filterable.svelte";

holdTimers();

const ALL = COUNTRIES.map(({ label }) => label);
/** The confirm key of the phone's keyboard. */
const confirm = () => fireEvent(byId("input"), "confirm", { value: searched() });

/** What onItemHighlighted told: the value and the index. */
function followHighlights() {
	const told: unknown[][] = [];
	return {
		told,
		onItemHighlighted: (value: unknown, { index }: { index: number }) => {
			told.push([value, index]);
		},
	};
}

describe("Select.Input on a phone", () => {
	it("opens no keyboard as the popup opens, and leads the screen reader to the selected item", async () => {
		await drawFilterable({ defaultValue: "de" });
		const phone = startPhone();
		await phone.tap(byId("trigger"));
		await later();
		expect(phone.keyboard).toBeNull();
		expect(phone.moves).toEqual(["reader:Germany"]);
	});

	it("keeps the keyboard open for a tap on Clear", async () => {
		await drawFilterable({ defaultOpen: true });
		const phone = startPhone();
		await phone.tap(byId("input"));
		await search("jap");
		await phone.tap(byId("clear"));
		expect(phone.keyboard).toBe("input");
		expect(searched()).toBe("");
		expect(items()).toEqual(ALL);
	});

	it("keeps the keyboard open for a tap on an item, of several values", async () => {
		await drawFilterable({ multiple: true, defaultOpen: true });
		const phone = startPhone();
		await phone.tap(byId("input"));
		await phone.tap(byId("Japan"));
		expect(phone.keyboard).toBe("input");
	});

	it.each(["list", "popup"])(
		"keeps the keyboard open for a tap on the %s's own ground",
		async (id) => {
			await drawFilterable({ defaultOpen: true });
			const phone = startPhone();
			await phone.tap(byId("input"));
			await phone.tap(byId(id));
			expect(phone.keyboard).toBe("input");
			expect(isShown("popup")).toBe(true);
		},
	);

	it("closes on Back and leads the screen reader to the trigger", async () => {
		const { log } = await drawFilterable();
		const phone = startPhone();
		await phone.tap(byId("trigger"));
		await phone.tap(byId("input"));
		await goBack();
		await later();
		expect(isShown("popup")).toBe(false);
		expect(log.at(-1)).toBe("close escape-key");
		expect(phone.moves.at(-1)).toBe("reader:trigger");
	});

	it("filters by each letter of an Android keyboard, which takes all typing for one composition", async () => {
		await drawFilterable({ defaultOpen: true });
		await fireEvent(byId("input"), "input", { value: "ja", isComposing: true });
		expect(items()).toEqual(["Japan"]);
	});

	it("waits on iOS until a composed word is done", async () => {
		await drawFilterable({ defaultOpen: true }, "iOS");
		await fireEvent(byId("input"), "input", { value: "ja", isComposing: true });
		expect(items()).toEqual(ALL);
		await fireEvent(byId("input"), "input", { value: "ja", isComposing: false });
		expect(items()).toEqual(["Japan"]);
	});

	it("takes a text longer than Lynx's own limit of 140", async () => {
		await drawFilterable({ defaultOpen: true });
		const long = "a".repeat(200);
		await search(long);
		expect(searched()).toBe(long);
	});

	it("has a confirm key that says done", async () => {
		await drawFilterable({ defaultOpen: true });
		expect(byId("input").attribute("confirm-type")).toBe("done");
	});

	it("does nothing with the confirm key while no item is highlighted", async () => {
		const { log } = await drawFilterable({ defaultOpen: true });
		await search("ger");
		log.length = 0;
		await confirm();
		expect(isShown("popup")).toBe(true);
		expect(log).toEqual([]);
	});

	it("closes with the confirm key once that took the highlighted match", async () => {
		const { log } = await drawFilterable({ provider: { autoHighlight: true }, defaultOpen: true });
		await search("ger");
		await confirm();
		expect(isShown("popup")).toBe(false);
		expect(byId("value").text).toBe("Germany");
		expect(log).toContain('"de" item-press');
		expect(log.join()).not.toContain("submit");
	});

	it.each([
		{ what: "a read-only select", props: { readOnly: true } },
		{
			what: "an item that is off",
			props: { countries: [{ value: "jp", label: "Japan", disabled: true }] },
		},
	])("takes nothing with the confirm key from $what, and stays open", async ({ props }) => {
		const { log } = await drawFilterable({
			...props,
			provider: { autoHighlight: true },
			defaultOpen: true,
		});
		await search("jap");
		expect(highlighted()).toEqual(["Japan"]);
		await confirm();
		await tap("Japan");
		expect(isShown("popup")).toBe(true);
		expect(log.join()).not.toContain("item-press");
	});

	it("takes nothing with the confirm key once the popup is on its way out", async () => {
		const { log } = await drawFilterable({ provider: { autoHighlight: "always" } });
		await tap("trigger");
		hostApp.answer("boundingClientRect", (_, element) => {
			void fireEvent(element, "transitionstart");
			return { left: 0, top: 0, right: 10, bottom: 10, width: 10, height: 10 };
		});
		await tapOutside();
		expect(classesOf("popup")).toContain("ui-ending-style");
		log.length = 0;
		await confirm();
		expect(log).toEqual([]);
	});

	it("is off by itself in a select that is on", async () => {
		await drawFilterable({ input: { disabled: true }, defaultOpen: true });
		expect(byId("input").attribute("disabled")).toBe(true);
		await tap("Japan");
		expect(byId("value").text).toBe("Japan");
	});

	it("is off, with Clear, while the select is", async () => {
		await drawFilterable({ disabled: true, open: true, provider: { value: "jap" } });
		expect(byId("input").attribute("disabled")).toBe(true);
		await tap("clear");
		expect(searched()).toBe("jap");
		expect(classesOf("clear")).toContain("ui-disabled");
	});
});

describe("Select.Clear", () => {
	it("empties the text and leaves the value, and is there only with a text", async () => {
		const { log } = await drawFilterable({ defaultValue: "de", defaultOpen: true });
		expect(isShown("clear")).toBe(false);
		await search("jap");
		await tap("clear");
		expect(log.at(-1)).toBe('query "" clear-press');
		expect(items()).toEqual(ALL);
		expect(byId("value").text).toBe("Germany");
		expect(isShown("clear")).toBe(false);
	});

	it("does nothing while it is off by itself, and says so", async () => {
		await drawFilterable({ clear: { disabled: true }, defaultOpen: true });
		await search("jap");
		await tap("clear");
		expect(searched()).toBe("jap");
		expect(classesOf("clear")).toContain("ui-disabled");
		expect(byId("clear").attribute("accessibility-traits")).toBe("button,disabled");
	});

	it("is a button that a screen reader can go to, as that has no Escape", async () => {
		await drawFilterable({
			clear: { "accessibility-label": "Clear the search" },
			defaultOpen: true,
		});
		await search("jap");
		expect(byId("clear").attribute("accessibility-element")).toBe(true);
		expect(byId("clear").attribute("accessibility-label")).toBe("Clear the search");
	});

	it("runs the app's own handler first, which can keep the text", async () => {
		await drawFilterable({
			clear: { ontap: (event) => event.preventSohedraHandler() },
			defaultOpen: true,
		});
		await search("jap");
		await tap("clear");
		expect(searched()).toBe("jap");
	});
});

describe("The highlight while a phone's user searches", () => {
	it("is on the selected item as the popup opens, and on none without a value", async () => {
		const { rerender } = await drawFilterable({ value: "de" });
		await tap("trigger");
		expect(highlighted()).toEqual(["Germany"]);
		await tapOutside();
		await rerender({ value: null });
		await tap("trigger");
		expect(highlighted()).toEqual([]);
	});

	it("is on the first item without a query too, with autoHighlight 'always'", async () => {
		await drawFilterable({ provider: { autoHighlight: "always" }, defaultOpen: true });
		expect(highlighted()).toEqual(["Australia"]);
		await search("ger");
		expect(highlighted()).toEqual(["Germany"]);
		await search("");
		expect(highlighted()).toEqual(["Australia"]);
	});

	it("is told to the app once the matches are settled, also as another item takes its place", async () => {
		const { told, onItemHighlighted } = followHighlights();
		await drawFilterable({
			provider: { autoHighlight: true },
			defaultOpen: true,
			onItemHighlighted,
		});
		await search("a");
		expect(told).toEqual([["au", 0]]);
		await search("an");
		expect(told).toEqual([
			["au", 0],
			["fr", 0],
		]);
	});

	it("is told of only the selected item on the opening after a search", async () => {
		const { told, onItemHighlighted } = followHighlights();
		await drawFilterable({ defaultValue: "jp", onItemHighlighted });
		await tap("trigger");
		await search("a");
		await goBack();
		await later();
		told.length = 0;
		await tap("trigger");
		expect(told).toEqual([["jp", 3]]);
	});

	it("opens a long list at the selected item", async () => {
		const countries = Array.from({ length: 60 }, (_, index) => ({
			value: `c${index}`,
			label: `Country ${index}`,
		}));
		await drawFilterable({ countries, defaultValue: "c50" });
		const scrolledTo = new Set<unknown>();
		hostApp.answer("scrollIntoView", (_, element) => {
			scrolledTo.add(element.attribute("data-testid"));
		});
		await tap("trigger");
		await later();
		expect([...scrolledTo]).toEqual(["Country 50"]);
	});

	it("shows the search field as the one in use while it has the keyboard", async () => {
		await drawFilterable();
		const phone = startPhone();
		await phone.tap(byId("trigger"));
		expect(classesOf("input")).not.toContain("ui-highlighted");
		await phone.tap(byId("input"));
		expect(classesOf("input")).toContain("ui-highlighted");
		// The keyboard's own key puts it away.
		await fireEvent(byId("input"), "blur");
		expect(classesOf("input")).not.toContain("ui-highlighted");
	});
});
