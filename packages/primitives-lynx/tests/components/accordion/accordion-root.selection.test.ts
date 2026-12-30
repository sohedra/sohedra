import { render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import type {
	AccordionItemChangeEventDetails,
	AccordionRootChangeEventDetails,
} from "../../../src/index.js";
import {
	answered,
	byId,
	classesOf,
	drawPhone,
	isShown,
	layOutContent,
	tap,
} from "../../kit/kit-accordion.js";
import AccordionOwned from "./fixtures/accordion-owned.svelte";

const cancels = (_: unknown, details: { cancel(): void }) => details.cancel();

describe("Accordion's open items", () => {
	it("are the last one tapped, until it is tapped again", async () => {
		const { log } = await drawPhone();
		expect(answered()).toEqual([]);
		await tap("shipping-trigger");
		await tap("returns-trigger");
		expect(answered()).toEqual(["returns"]);
		await tap("returns-trigger");
		expect(answered()).toEqual([]);
		expect(log).toEqual([
			"open shipping",
			"[shipping] trigger-press",
			"open returns",
			"[returns] trigger-press",
			"close returns",
			"[] trigger-press",
		]);
	});

	it("are each one tapped with `multiple`", async () => {
		const { log } = await drawPhone({ multiple: true });
		await tap("returns-trigger");
		await tap("shipping-trigger");
		expect(answered()).toEqual(["shipping", "returns"]);
		await tap("returns-trigger");
		expect(answered()).toEqual(["shipping"]);
		expect(log.filter((line) => line.startsWith("["))).toEqual([
			"[returns] trigger-press",
			"[returns,shipping] trigger-press",
			"[shipping] trigger-press",
		]);
	});

	it("are those of `defaultValue` at first", async () => {
		await drawPhone({ multiple: true, defaultValue: ["shipping", "sizes"] });
		expect(answered()).toEqual(["shipping", "sizes"]);
		await tap("sizes-trigger");
		expect(answered()).toEqual(["shipping"]);
	});

	it("are told apart without a value of their own", async () => {
		const none = { value: undefined };
		await drawPhone({ items: { shipping: none, returns: none, sizes: none } });
		await tap("returns-trigger");
		expect(answered()).toEqual(["returns"]);
		await tap("sizes-trigger");
		expect(answered()).toEqual(["sizes"]);
	});

	it.each([false, true])(
		"stay as they are when the app cancels, `multiple` %s",
		async (multiple) => {
			const { log } = await drawPhone({
				multiple,
				defaultValue: ["returns"],
				onValueChange: cancels,
			});
			await tap("shipping-trigger");
			await tap("returns-trigger");
			expect(answered()).toEqual(["returns"]);
			expect(log.filter((line) => line.startsWith("["))).toHaveLength(2);
		},
	);

	it("stay as they are when an item cancels, which the accordion isn't told of", async () => {
		const { log } = await drawPhone({ items: { returns: { onOpenChange: cancels } } });
		await tap("returns-trigger");
		expect([answered(), log]).toEqual([[], ["open returns"]]);
		await tap("sizes-trigger");
		expect(answered()).toEqual(["sizes"]);
	});

	it("come with the tap that changed them, for the item and the accordion", async () => {
		const events: string[] = [];
		const hears = (
			_: unknown,
			{ event, reason }: AccordionItemChangeEventDetails | AccordionRootChangeEventDetails,
		) => void events.push(`${(event as { type: string }).type} ${reason}`);
		await drawPhone({ onValueChange: hears, items: { returns: { onOpenChange: hears } } });
		await tap("returns-trigger");
		expect(events).toEqual(["tap trigger-press", "tap trigger-press"]);
	});

	it("follow the app's own value", async () => {
		const { rerender, log } = await drawPhone({ value: ["shipping"] });
		await rerender({ value: ["sizes"] });
		expect(answered()).toEqual(["sizes"]);
		await rerender({ value: [] });
		expect([answered(), log]).toEqual([[], []]);
	});

	it("can lose an item that the app takes away while it is open", async () => {
		const { rerender } = await drawPhone({ defaultValue: ["returns"] });
		await rerender({ names: ["shipping", "sizes"] });
		await tap("sizes-trigger");
		expect(answered()).toEqual(["sizes"]);
	});
});

describe("Accordion with a value that the app keeps", () => {
	const shown = () => ["profile", "privacy", "billing"].filter((name) => isShown(`${name}-panel`));

	it("opens and closes with it", async () => {
		await render(AccordionOwned);
		await layOutContent("profile-panel");
		await tap("billing-trigger");
		expect([shown(), byId("count").text]).toEqual([["profile", "billing"], "2 open"]);
		await tap("profile-trigger");
		expect(shown()).toEqual(["billing"]);
	});

	it("opens what the app adds to it in place", async () => {
		await render(AccordionOwned);
		await tap("all");
		expect(shown()).toEqual(["profile", "privacy", "billing"]);
		await layOutContent("privacy-panel");
		await tap("privacy-trigger");
		expect([shown(), byId("count").text]).toEqual([["profile", "billing"], "2 open"]);
	});

	it("shows only what the app takes over", async () => {
		await render(AccordionOwned, { props: { most: 2 } });
		await tap("privacy-trigger");
		await tap("billing-trigger");
		expect([shown(), byId("count").text]).toEqual([["profile", "privacy"], "2 open"]);
		expect(byId("billing-trigger").attribute("class")).not.toContain("ui-panel-open");
	});
});

describe("A disabled accordion", () => {
	it.each([
		["the root", { disabled: true }],
		["the item", { items: { returns: { disabled: true } } }],
		["the trigger", { trigger: { disabled: true } }],
	])("keeps an item as it is when %s is disabled", async (_name, props) => {
		const { log } = await drawPhone({ defaultValue: ["returns"], ...props });
		await tap("returns-trigger");
		expect([answered(), log]).toEqual([["returns"], []]);
		expect(classesOf("returns-trigger")).toContain("ui-disabled");
	});

	it("still takes a tap on the items that are on, and follows the app", async () => {
		const { rerender } = await drawPhone({ items: { returns: { disabled: true } } });
		expect(classesOf("sizes-trigger")).not.toContain("ui-disabled");
		await tap("sizes-trigger");
		expect(answered()).toEqual(["sizes"]);
		await rerender({ value: ["returns"] });
		expect(answered()).toEqual(["returns"]);
	});

	it("takes taps again once it is on", async () => {
		const { rerender } = await drawPhone({ disabled: true });
		await rerender({ disabled: false });
		await tap("returns-trigger");
		expect(answered()).toEqual(["returns"]);
	});
});
