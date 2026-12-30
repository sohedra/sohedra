import { MouseButtons } from "@opentui/core/testing";
import { describe, expect, it } from "vitest";

import type { ComboboxRootOpenChangeEventDetails } from "../../../src/index.js";
import { drawCombobox } from "../../kit/kit-combobox.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import ComboboxClosesInEffect from "./fixtures/combobox-closes-in-effect.svelte";

const FRUIT = ["Apple", "Banana", "Cherry"];
const cancel = (_: boolean, details: ComboboxRootOpenChangeEventDetails) => details.cancel();

describe("Combobox.Root", () => {
	it("opens and closes as the app sets `open`, without telling it", async () => {
		const { log, props, act, names } = await drawCombobox({ open: false });
		props.open = true;
		await act();
		expect(names()).toEqual(FRUIT);
		props.open = false;
		await act();
		expect(names()).toBeNull();
		expect(log).toEqual([]);
	});

	it("is open from the start with `defaultOpen`, and a choice closes it", async () => {
		const { click, names, text } = await drawCombobox({ root: { defaultOpen: true } });
		expect(names()).toEqual(FRUIT);
		await click("item Banana");
		expect(names()).toBeNull();
		expect(text()).toBe("Banana");
	});

	it.each([
		{ name: "cancels the close", props: { root: { defaultOpen: true, onOpenChange: cancel } } },
		{ name: "keeps its own `open`", props: { open: true, keepsOpen: true } },
	])("stays open when the app $name", async ({ props }) => {
		const { log, focus, press, click, names } = await drawCombobox(props);
		await focus("input");
		await press("Escape");
		await click("page", 35);
		await click("item Banana");
		expect(names()).not.toBeNull();
		expect(log).toEqual([
			"false:escape-key",
			"false:outside-press",
			'"Banana":item-press',
			"false:item-press",
		]);
	});

	it("stays closed when the app cancels the opening, and the text stays typed", async () => {
		const { log, click, focus, press, type, names, text } = await drawCombobox({
			root: { onOpenChange: cancel },
		});
		await click("input");
		await click("trigger");
		await focus("input");
		await press("Down");
		await type("a");
		expect(names()).toBeNull();
		expect(text()).toBe("a");
		expect(log).toEqual([
			"true:input-press",
			"true:trigger-press",
			"true:list-navigation",
			"true:input-change",
		]);
	});

	describe("a press on the input", () => {
		it("opens the list, and the next one leaves it open", async () => {
			const { log, click, names, focused } = await drawCombobox();
			await click("input");
			await click("input");
			expect(names()).toEqual(FRUIT);
			expect(focused()).toBe("input");
			expect(log).toEqual(["true:input-press"]);
		});

		it("with the right button opens nothing", async () => {
			const { log, act, mouse, boxOf } = await drawCombobox();
			const [x, y] = boxOf("input");
			await act(() => mouse.click(x, y, MouseButtons.RIGHT));
			expect(log).toEqual([]);
		});

		it("opens nothing with `openOnInputClick={false}`, as typing does", async () => {
			const { log, click, type, names } = await drawCombobox({
				root: { openOnInputClick: false },
			});
			await click("input");
			await click("group", 28);
			expect(names()).toBeNull();
			await type("b");
			expect(names()).toEqual(["Banana"]);
			expect(log).toEqual(["true:input-change"]);
		});
	});

	it("closes as the input is emptied with `openOnInputClick={false}`, and stays open without it", async () => {
		const { log, props, act, focus, type, press, names } = await drawCombobox({
			root: { openOnInputClick: false },
		});
		await focus("input");
		await type("b");
		await press("Back");
		expect(names()).toBeNull();
		expect(log.at(-1)).toBe("false:input-clear");
		props.root = {};
		await act();
		await type("b");
		await press("Back");
		expect(names()).toEqual(FRUIT);
	});

	describe("close()", () => {
		it("closes with a reason of its own, and tells the app nothing while it is closed", async () => {
			const { app, log, act, names } = await drawCombobox({ root: { defaultOpen: true } });
			await act(app.close);
			expect(names()).toBeNull();
			await act(app.close);
			expect(log).toEqual(["false:imperative-action"]);
		});
	});

	describe("closed by an effect of the app", () => {
		it.each([{ open: true }, { open: false }])(
			"finishes closing, with open=$open from the start",
			async (props) => {
				const { log, act, click, linesOf } = await drawScreen(ComboboxClosesInEffect, props);
				if (!props.open) {
					await click("input");
				}
				await expect.poll(async () => (await act(), log.at(-1))).toBe("complete:false");
				expect(linesOf("popup")).toBeNull();
			},
		);
	});
});
