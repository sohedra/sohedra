import { render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import {
	byId,
	drawPhone,
	isShown,
	items,
	selected,
	tap,
	type,
	typed,
	type ComboboxPageProps,
} from "../../kit/kit-combobox.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import { CITIES, type CityGroup } from "./fixtures/app-combobox.svelte";
import ComboboxOfPeople from "./fixtures/combobox-of-people.svelte";

holdTimers();

const COUNTRIES: readonly CityGroup[] = [
	{ name: "Turkey", items: ["Ankara", "Izmir"] },
	{ name: "Germany", items: ["Berlin", "Bonn"] },
	{ name: "Italy", items: ["Bologna", "Bari"] },
];
const groups = () => COUNTRIES.map(({ name }) => name).filter(isShown);

describe("What a combobox lists", () => {
	it("matches anywhere in the name, whatever the case, accents and spaces around", async () => {
		await drawPhone();
		await type("AO p");
		expect(items()).toEqual(["São Paulo"]);
		await type("  bo ");
		expect(items()).toEqual(["Bologna"]);
	});

	it("says that nothing matches, and lists all again once the text is gone", async () => {
		await drawPhone();
		await type("x");
		expect([items(), byId("empty").text]).toEqual([[], "No city"]);
		await type("");
		expect([items(), byId("empty").text]).toEqual([CITIES, ""]);
	});

	it("follows the app's own `filter`, which gets the item and the text", async () => {
		const filter = vi.fn((item: unknown, query: string) => String(item).startsWith(query));
		await drawPhone({ filter });
		await type("A");
		expect(items()).toEqual(["Ankara", "Athens"]);
		expect(filter).toHaveBeenCalledWith("Berlin", "A", undefined);
	});

	it("is everything with `filter` off", async () => {
		await drawPhone({ filter: null });
		await type("x");
		expect(items()).toEqual(CITIES);
	});

	it("is what the app gives as `filteredItems`, in its order", async () => {
		const { rerender } = await drawPhone({ filteredItems: CITIES });
		await type("b");
		expect(items()).toEqual(CITIES);
		await rerender({ filteredItems: ["Bologna", "Berlin"] });
		expect(items()).toEqual(["Bologna", "Berlin"]);
		await rerender({ filteredItems: [] });
		expect([items(), byId("empty").text]).toEqual([[], "No city"]);
	});

	it("is as long as `limit` says", async () => {
		const { rerender } = await drawPhone({ limit: 2, defaultOpen: true });
		expect(items()).toEqual(["Ankara", "Athens"]);
		await type("b");
		expect(items()).toEqual(["Berlin", "Bologna"]);
		await rerender({ limit: 1 });
		expect(items()).toEqual(["Berlin"]);
		await rerender({ limit: 0 });
		expect(items()).toEqual([]);
		await rerender({ limit: -1 });
		expect(items()).toEqual(["Berlin", "Bologna"]);
	});

	it("follows items that the app loads, changes and takes away", async () => {
		const { rerender } = await drawPhone({ items: [], defaultOpen: true });
		expect(byId("empty").text).toBe("No city");
		await rerender({ items: ["Oslo", "Lima"] });
		expect([items(), byId("empty").text]).toEqual([["Oslo", "Lima"], ""]);
		await type("l");
		await rerender({ items: ["Oslo", "Lima", "Lyon"] });
		expect(items()).toEqual(["Oslo", "Lima", "Lyon"]);
	});

	it("is up to the app that renders its items itself", async () => {
		const { rerender } = await drawPhone({ isListed: false });
		await type("x");
		expect(items()).toEqual(CITIES);
		await rerender({ items: [] });
		expect(byId("empty").text).toBe("No city");
	});

	it("keeps an item apart from another of the same name", async () => {
		await drawPhone({ items: ["Bonn", "Bonn"], defaultOpen: true });
		expect(items()).toEqual(["Bonn", "Bonn"]);
	});
});

describe("Groups of a combobox's items", () => {
	const grouped = { items: COUNTRIES } as ComboboxPageProps;

	it("are listed with their names, and go once none of their items match", async () => {
		await drawPhone({ ...grouped, defaultOpen: true });
		expect([groups(), items()]).toEqual([
			["Turkey", "Germany", "Italy"],
			["Ankara", "Izmir", "Berlin", "Bonn", "Bologna", "Bari"],
		]);
		await type("bo");
		expect([groups(), items()]).toEqual([
			["Germany", "Italy"],
			["Bonn", "Bologna"],
		]);
	});

	it("share one `limit`", async () => {
		await drawPhone({ ...grouped, limit: 3, defaultOpen: true });
		expect([groups(), items()]).toEqual([
			["Turkey", "Germany"],
			["Ankara", "Izmir", "Berlin"],
		]);
	});

	it("give their items as values", async () => {
		const { log } = await drawPhone({ ...grouped, defaultOpen: true });
		await tap("Bonn");
		await later();
		expect([typed(), log[1]]).toEqual(["Bonn", '"Bonn" item-press']);
	});
});

describe("Combobox.createItems", () => {
	it("gives each item its value and its name", async () => {
		const log: string[] = [];
		await render(ComboboxOfPeople, { props: { log, defaultValue: 2 } });
		expect(typed()).toBe("Grace Hopper");
		await tap("input");
		expect(selected()).toEqual(["Grace Hopper"]);
		await type("alan");
		expect(items()).toEqual(["Alan Turing"]);
		await tap("Alan Turing");
		await later();
		expect([typed(), log.at(-1)]).toEqual(["Alan Turing", "3"]);
	});

	it("names a value that isn't among the items by itself", async () => {
		await render(ComboboxOfPeople, { props: { defaultValue: 9 } });
		expect(typed()).toBe("9");
	});
});

describe("Combobox.useFilter and useFilteredItems", () => {
	it("filter in the app as the combobox does, by an item's name", async () => {
		await render(ComboboxOfPeople, { props: { filtersItself: true, defaultValue: 2 } });
		await tap("input");
		expect(items()).toEqual(["Ada Lovelace", "Grace Hopper", "Alan Turing"]);
		expect(byId("count").text).toBe("3 people");
		await type("AL");
		expect([items(), byId("count").text]).toEqual([["Alan Turing"], "1 people"]);
	});
});
