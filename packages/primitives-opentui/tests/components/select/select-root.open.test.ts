import { describe, expect, it } from "vitest";

import type { SelectRootOpenChangeEventDetails } from "../../../src/index.js";
import { drawSelect } from "../../kit/kit-select.svelte.js";
import SelectApp from "./fixtures/select-app.svelte";
import SelectOpensOnAttach from "./fixtures/select-opens-on-attach.svelte";

const FRUIT = ["Apple", "Banana", "Cherry"];

describe("Select.Root", () => {
	it("opens and closes as the app sets `open`, without telling it", async () => {
		const { log, props, act, listed } = await drawSelect(SelectApp, { open: false });
		props.open = true;
		await act();
		expect(listed()).toEqual(FRUIT);
		props.open = false;
		await act();
		expect(listed()).toBeNull();
		expect(log).toEqual([]);
	});

	it("is open from the start with `defaultOpen`, and Escape closes it", async () => {
		const { press, listed } = await drawSelect(SelectApp, { root: { defaultOpen: true } });
		expect(listed()).toEqual(FRUIT);
		await press("Escape");
		expect(listed()).toBeNull();
	});

	it("is open from the start with `defaultOpen`, and a choice closes it", async () => {
		const { click, listed, label } = await drawSelect(SelectApp, { root: { defaultOpen: true } });
		await click("item Banana");
		expect(listed()).toBeNull();
		expect(label()).toBe("banana");
	});

	it("stays closed with `open={false}` and `defaultOpen`", async () => {
		const { listed } = await drawSelect(SelectApp, { open: false, root: { defaultOpen: true } });
		expect(listed()).toBeNull();
	});

	it("stays open when the app cancels the close", async () => {
		const { log, press, click, listed } = await drawSelect(SelectApp, {
			root: {
				defaultOpen: true,
				onOpenChange: (_: boolean, details: SelectRootOpenChangeEventDetails) => details.cancel(),
			},
		});
		await press("Escape");
		await click("after");
		await click("item Banana");
		expect(listed()).not.toBeNull();
		expect(log).toEqual([
			"false:escape-key",
			"false:outside-press",
			'"banana":item-press',
			"false:item-press",
		]);
	});

	it("stays open when the app keeps its own `open`", async () => {
		const { log, press, listed } = await drawSelect(SelectApp, { open: true, keepsOpen: true });
		await press("Escape");
		expect(listed()).toEqual(FRUIT);
		expect(log).toEqual(["false:escape-key"]);
	});

	it("stays closed when the app cancels the opening, and its trigger says so", async () => {
		const { log, click, focus, press, listed, linesOf, focused } = await drawSelect(SelectApp, {
			root: {
				onOpenChange: (_: boolean, details: SelectRootOpenChangeEventDetails) => details.cancel(),
			},
		});
		await click("trigger");
		await focus("trigger");
		await press("Down");
		expect(listed()).toBeNull();
		expect(linesOf("trigger")).toEqual(["Pick one ▼"]);
		expect(focused()).toBe("trigger");
		expect(log).toEqual(["true:trigger-press", "true:list-navigation"]);
	});

	it("names its trigger and the event as it opens and closes", async () => {
		const heard: SelectRootOpenChangeEventDetails[] = [];
		const { find, click, press } = await drawSelect(SelectApp, {
			root: { onOpenChange: (_, details) => void heard.push(details) },
		});
		await click("trigger");
		await press("Escape");
		await click("trigger");
		await click("trigger");
		const names = heard.map(({ trigger }) => trigger?.renderable === find("trigger"));
		expect(names).toEqual([true, true, true, true]);
		expect(heard.map(({ event }) => event)).toMatchObject([
			{ type: "down" },
			{ name: "escape" },
			{ type: "down" },
			{ type: "down" },
		]);
	});

	describe("close()", () => {
		it("closes with a reason of its own", async () => {
			const { app, log, act, listed } = await drawSelect(SelectApp, {
				root: { defaultOpen: true },
			});
			await act(app.close);
			expect(listed()).toBeNull();
			expect(log).toEqual(["false:imperative-action"]);
		});

		it("tells the app nothing while the select is closed", async () => {
			const { app, log, act } = await drawSelect(SelectApp, {});
			await act(app.close);
			expect(log).toEqual([]);
		});

		it("tells the app nothing after it kept the select closed", async () => {
			const { app, log, act, click } = await drawSelect(SelectApp, {
				open: false,
				keepsOpen: true,
			});
			await click("trigger");
			await act(app.close);
			expect(log).toEqual(["true:trigger-press"]);
		});
	});

	it("opens as a part of the app inside it appears", async () => {
		const { listed } = await drawSelect(SelectOpensOnAttach, {});
		expect(listed()).toEqual(["Apple"]);
	});
});
