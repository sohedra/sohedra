import { fireEvent, hostApp } from "@sohedra/svelte-lynx/testing";
import { createAttachmentKey } from "svelte/attachments";
import { describe, expect, it, vi } from "vitest";

import { Select, type SelectFilterProviderChangeEventDetails } from "../../../src/index.js";
import { startTransitions } from "../../kit/kit-animations.js";
import {
	byId,
	classesOf,
	drawFilterable,
	goBack,
	highlighted,
	isShown,
	items,
	layOutItems,
	search,
	searched,
	selected,
	tap,
} from "../../kit/kit-select.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import { COUNTRIES } from "./fixtures/select-filterable.svelte";

holdTimers();

const ALL = COUNTRIES.map(({ label }) => label);
const named = (...names: string[]) => names.map((name) => ({ value: name, label: name }));
const queries = (log: readonly string[]) => log.filter((entry) => entry.startsWith("query"));
const cancelsFor =
	(is: (details: SelectFilterProviderChangeEventDetails) => boolean) =>
	(_query: string, details: SelectFilterProviderChangeEventDetails) => {
		if (is(details)) {
			details.cancel();
		}
	};

describe("Select's filter", () => {
	it("takes one punctuation mark for another", async () => {
		await drawFilterable({
			countries: named("Guinea-Bissau", "Côte d’Ivoire", "Peru"),
			defaultOpen: true,
		});
		await search("guinea bissau");
		expect(items()).toEqual(["Guinea-Bissau"]);
		await search("COTE D'IVOIRE");
		expect(items()).toEqual(["Côte d’Ivoire"]);
	});

	it("goes by an item's label where that isn't what it shows", async () => {
		await drawFilterable({
			countries: [
				{ value: "nl", label: "Netherlands", name: "Holland" },
				{ value: "jp", label: "Japan" },
			],
			defaultOpen: true,
		});
		await search("holl");
		expect(items()).toEqual(["Netherlands"]);
		await search("nether");
		expect(items()).toEqual([]);
	});

	it("goes by the app's own function", async () => {
		await drawFilterable({
			provider: { filter: (text, query) => text.length === Number(query) },
			defaultOpen: true,
		});
		await search("6");
		expect(items()).toEqual(["France"]);
	});

	it("keeps and leaves out an item that is off like any other", async () => {
		await drawFilterable({
			countries: [{ value: "fr", label: "France", disabled: true }, ...named("Japan")],
			defaultOpen: true,
		});
		await search("fra");
		expect(items()).toEqual(["France"]);
		await search("jap");
		expect(items()).toEqual(["Japan"]);
	});

	it("looks at an item that comes while something is searched for", async () => {
		const { rerender } = await drawFilterable({ defaultOpen: true });
		await search("ja");
		await rerender({ countries: [...COUNTRIES, ...named("Jamaica", "Peru")] });
		expect(items()).toEqual(["Japan", "Jamaica"]);
	});

	it("tells in the message for no match what was searched for", async () => {
		await drawFilterable({ defaultOpen: true });
		expect(isShown("empty")).toBe(false);
		await search("Narnia");
		expect(byId("empty").text).toBe("No country is called “Narnia”");
		await search("Narni");
		expect(byId("empty").text).toBe("No country is called “Narni”");
	});

	it("hides a group that it left no items in", async () => {
		const [au, fr, de, jp] = COUNTRIES;
		await drawFilterable({
			continents: [
				{ name: "Europe", countries: [fr!, de!] },
				{ name: "Elsewhere", countries: [au!, jp!] },
			],
			defaultOpen: true,
		});
		await search("jap");
		expect([isShown("Europe"), isShown("Elsewhere")]).toEqual([false, true]);
		await search("");
		expect([isShown("Europe"), isShown("Elsewhere")]).toEqual([true, true]);
	});

	it("says that nothing is found once the only match leaves the list", async () => {
		const { rerender } = await drawFilterable({ defaultOpen: true });
		await search("jap");
		expect(isShown("empty")).toBe(false);
		await rerender({ countries: COUNTRIES.filter(({ value }) => value !== "jp") });
		expect(isShown("empty")).toBe(true);
	});

	it("never draws the message for no match as it opens with items", async () => {
		const drawn = vi.fn();
		await drawFilterable({ empty: { [createAttachmentKey()]: drawn } });
		await tap("trigger");
		await later();
		expect(items()).toEqual(ALL);
		expect(drawn).not.toHaveBeenCalled();
	});

	it("leaves a plain select in its popup alone", async () => {
		await drawFilterable({ hasInnerSelect: true, defaultOpen: true });
		await search("jap");
		await tap("inner-trigger");
		expect([isShown("Asia"), isShown("Europe")]).toEqual([true, true]);
	});
});

describe("Select's items, filtered by the app", () => {
	it("are shown as the app gives them", async () => {
		await drawFilterable({
			// By the code, which the select's own filter doesn't know.
			find: (query) => COUNTRIES.filter((country) => country.value.includes(query)),
			defaultOpen: true,
		});
		await search("jp");
		expect(items()).toEqual(["Japan"]);
	});

	it("keep the first of them highlighted with autoHighlight in another order too", async () => {
		const { rerender } = await drawFilterable({
			countries: named("A", "B", "C"),
			provider: { filter: null, autoHighlight: true },
			defaultOpen: true,
		});
		await search("q");
		expect(highlighted()).toEqual(["A"]);
		await rerender({ countries: named("C", "B", "A") });
		await layOutItems();
		expect(highlighted()).toEqual(["C"]);
		await fireEvent(byId("input"), "confirm", { value: "q" });
		expect(byId("value").text).toBe("C");
	});

	it("keep the first of them highlighted with autoHighlight, whichever come", async () => {
		const drawn = await drawFilterable({
			countries: named("A", "B"),
			provider: { filter: null, autoHighlight: true },
			defaultOpen: true,
		});
		await search("q");
		expect(highlighted()).toEqual(["A"]);
		await drawn.rerender({ countries: [] });
		await drawn.rerender({ countries: named("X", "Y") });
		expect(highlighted()).toEqual(["X"]);
	});
});

describe("Select's query", () => {
	it("reports typing as input-change and an emptied field as input-clear", async () => {
		const { log } = await drawFilterable({ defaultOpen: true });
		await search("j");
		await search("");
		expect(queries(log)).toEqual(['query "j" input-change', 'query "" input-clear']);
	});

	it("goes once a choice has closed the popup, for the next opening", async () => {
		const { log } = await drawFilterable();
		await tap("trigger");
		await search("ja");
		log.length = 0;
		await tap("Japan");
		await later();
		expect(log).toEqual(['"jp" item-press', "close item-press", 'query "" popup-close']);
		await tap("trigger");
		expect(searched()).toBe("");
		expect(items()).toEqual(ALL);
	});

	it("starts the list from its top with each letter", async () => {
		await drawFilterable({ defaultOpen: true });
		const scrolls: unknown[] = [];
		hostApp.answer("scrollTo", (params, element) => {
			scrolls.push([element.attribute("data-testid"), params]);
		});
		await search("ja");
		const toStart = ["list", { index: 0, smooth: false }];
		expect(scrolls).toEqual([toStart, toStart]);
	});

	it("writes the old text back in the field when the app refuses an edit", async () => {
		await drawFilterable({
			provider: { onValueChange: cancelsFor(({ reason }) => reason === "input-change") },
			defaultOpen: true,
		});
		await search("j");
		expect(searched()).toBe("");
		expect(items()).toEqual(ALL);
	});

	it("starts from the app's default", async () => {
		await drawFilterable({ provider: { defaultValue: "an" } });
		await tap("trigger");
		expect(searched()).toBe("an");
		expect(items()).toEqual(["France", "Germany", "Japan"]);
	});

	it("is the app's with `value`", async () => {
		const { rerender } = await drawFilterable({ provider: { value: "jap" }, defaultOpen: true });
		expect(items()).toEqual(["Japan"]);
		await rerender({ provider: { value: "ger" } });
		expect(searched()).toBe("ger");
		expect(items()).toEqual(["Germany"]);
	});

	it("stays for the next opening when the app refuses to clear it", async () => {
		await drawFilterable({
			provider: { onValueChange: cancelsFor(({ reason }) => reason === "popup-close") },
		});
		await tap("trigger");
		await search("jap");
		await goBack();
		await later();
		await tap("trigger");
		expect(searched()).toBe("jap");
		expect(items()).toEqual(["Japan"]);
	});
});

describe("Select's query with several values", () => {
	it("goes with a tap on an item, which is told apart", async () => {
		const { log } = await drawFilterable({ multiple: true, defaultOpen: true });
		await search("jap");
		await tap("Japan");
		expect(queries(log).at(-1)).toBe('query "" input-clear by an item');
		expect(searched()).toBe("");
		expect(items()).toEqual(ALL);
	});

	it("stays when the app refuses that", async () => {
		await drawFilterable({
			multiple: true,
			provider: { onValueChange: cancelsFor(({ isItemPress }) => isItemPress === true) },
			defaultOpen: true,
		});
		await search("jap");
		await tap("Japan");
		expect(searched()).toBe("jap");
		expect(items()).toEqual(["Japan"]);
		expect(selected()).toEqual(["Japan"]);
	});

	it("stays when the app refuses the item that was tapped", async () => {
		await drawFilterable({
			multiple: true,
			onValueChange: (_value, details) => details.cancel(),
			defaultOpen: true,
		});
		await search("jap");
		await tap("Japan");
		expect(selected()).toEqual([]);
		expect(searched()).toBe("jap");
		expect(items()).toEqual(["Japan"]);
	});

	it("stays when it is only spaces", async () => {
		const { log } = await drawFilterable({
			multiple: true,
			provider: { defaultValue: " " },
			defaultOpen: true,
		});
		await tap("France");
		expect(searched()).toBe(" ");
		expect(queries(log)).toEqual([]);
	});

	it.each([
		{ what: "chosen", value: [], query: "ger", name: "Germany" },
		{ what: "unchosen", value: ["de"], query: "ger", name: "Germany" },
		{ what: "unchosen from the middle", value: ["au", "fr", "jp"], query: "fra", name: "France" },
	])("leaves the item that was $what highlighted once it went", async ({ value, query, name }) => {
		await drawFilterable({ multiple: true, defaultValue: value, defaultOpen: true });
		await search(query);
		await tap(name);
		expect(items()).toEqual(ALL);
		expect(highlighted()).toEqual([name]);
	});

	it("adds a match to the values it left out, and stays open", async () => {
		const { log } = await drawFilterable({
			multiple: true,
			defaultValue: ["au", "fr"],
			defaultOpen: true,
		});
		await search("jap");
		expect(byId("value").text).toBe("Australia, France");
		await tap("Japan");
		expect(log).toContain('["au","fr","jp"] item-press');
		expect(isShown("popup")).toBe(true);
	});
});

describe("Select's value while its item is filtered out", () => {
	it("stays, with its label, and nothing is reported", async () => {
		const { log } = await drawFilterable({ defaultValue: "de", defaultOpen: true });
		await search("jap");
		await later();
		expect(byId("value").text).toBe("Germany");
		expect(log.at(-1)).toBe('query "jap" input-change');
		expect(log).toEqual(queries(log));
	});

	it("is what the form gets, without the query", async () => {
		const { log } = await drawFilterable({
			defaultValue: "de",
			defaultOpen: true,
			modal: false,
			provider: { defaultValue: "jap" },
			itemToStringValue: (code) => String(code).toUpperCase(),
		});
		await tap("send");
		expect(log).toContain('submit {"country":"DE"}');
	});
});

describe("A filterable select on its way out", () => {
	it("keeps the items it closed with, and clears the query once it is gone", async () => {
		const { log } = await drawFilterable({
			find: (query) => COUNTRIES.filter((country) => country.value.includes(query)),
		});
		await tap("trigger");
		await search("jp");
		log.length = 0;
		startTransitions();
		await goBack();
		expect(classesOf("popup")).toContain("ui-ending-style");
		expect(items()).toEqual(["Japan"]);
		expect(queries(log)).toEqual([]);
		await later(5000);
		expect(isShown("popup")).toBe(false);
		expect(queries(log)).toEqual(['query "" popup-close']);
	});

	it("highlights nothing new after its query was emptied", async () => {
		await drawFilterable({ defaultValue: "de" });
		await tap("trigger");
		await search("a");
		await search("");
		expect(highlighted()).toEqual([]);
		startTransitions();
		await goBack();
		expect(isShown("popup")).toBe(true);
		expect(highlighted()).toEqual([]);
	});

	it("is at the selected item without a query when it opens again", async () => {
		await drawFilterable({ defaultValue: "de", modal: false });
		await tap("trigger");
		await search("ja");
		const scrolledToStart = vi.fn();
		hostApp.answer("scrollTo", scrolledToStart);
		startTransitions();
		await goBack();
		await tap("trigger");
		expect(classesOf("popup")).toContain("ui-open");
		expect(searched()).toBe("");
		expect(items()).toEqual(ALL);
		expect(highlighted()).toEqual(["Germany"]);
		expect(scrolledToStart).not.toHaveBeenCalled();
	});

	it("takes no text that the keyboard still sends", async () => {
		const { log } = await drawFilterable({ provider: { autoHighlight: true } });
		await tap("trigger");
		await search("ja");
		startTransitions();
		await goBack();
		log.length = 0;
		await search("jap");
		await search("japan");
		expect(log).toEqual([]);
		expect(searched()).toBe("ja");
		expect(items()).toEqual(["Japan"]);
	});
});

describe("Select.useFilter", () => {
	it("matches anywhere, at the start or at the end, whatever the case and the accents", () => {
		const filter = Select.useFilter();
		expect(filter.contains("Résumé", "SUM")).toBe(true);
		expect(filter.startsWith("Résumé", "resu")).toBe(true);
		expect(filter.endsWith("Résumé", "me")).toBe(true);
		expect(filter.startsWith("Résumé", "me")).toBe(false);
	});

	it("reads an object through a function", () => {
		const { contains } = Select.useFilter();
		const japan = { code: "jp", name: "Japan" };
		expect(contains(japan, "apa", ({ name }) => name)).toBe(true);
		expect(contains(japan, "jp", ({ name }) => name)).toBe(false);
	});
});
