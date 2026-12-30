import { describe, expect, it } from "vitest";

import { drawSelect } from "../../kit/kit-select.svelte.js";
import SelectInPopup from "./fixtures/select-in-popup.svelte";

describe("Select.Root", () => {
	describe("in a Popover", () => {
		it.each([
			{ name: "a modal select in a popover", panel: {}, select: {} },
			{ name: "a modal select in a modal popover", panel: { modal: true }, select: {} },
			{ name: "a select in a modal popover", panel: { modal: true }, select: { modal: false } },
			{ name: "a select in a popover", panel: {}, select: { modal: false } },
		])("leaves the popover open once $name is chosen from", async ({ panel, select }) => {
			const { log, click, listed, linesOf, label } = await drawSelect(SelectInPopup, {
				panel,
				select,
			});
			await click("trigger");
			expect(listed()).toEqual(["Gala", "Fuji"]);
			await click("item Fuji");
			expect(listed()).toBeNull();
			expect(label()).toBe("Fuji");
			expect(linesOf("panel")).toEqual(["Fuji"]);
			expect(log).toEqual(["select:true:trigger-press", "select:false:item-press"]);
		});

		it("lets one press outside close the popover after the select opened twice", async () => {
			const { log, click, linesOf } = await drawSelect(SelectInPopup, {});
			await click("trigger");
			await click("item Gala");
			await click("trigger");
			await click("item Fuji");
			log.length = 0;
			await click("outside");
			expect(linesOf("panel")).toBeNull();
			expect(log).toEqual(["popover:false:outside-press"]);
		});

		it.each([
			{ name: "", props: {} },
			{ name: ", also on its Backdrop", props: { backdrop: true, select: { modal: false } } },
		])("closes before the popover on a press outside both$name", async ({ props }) => {
			const { log, click, listed, linesOf } = await drawSelect(SelectInPopup, props);
			await click("trigger");
			log.length = 0;
			await click("outside");
			expect(listed()).toBeNull();
			expect(linesOf("panel")).not.toBeNull();
			await click("outside");
			expect(linesOf("panel")).toBeNull();
			expect(log).toEqual(["select:false:outside-press", "popover:false:outside-press"]);
		});

		it.each([true, false])("closes before the popover on Escape, modal=%s", async (modal) => {
			const { log, click, press, listed, linesOf, focused } = await drawSelect(SelectInPopup, {
				select: { modal },
			});
			await click("trigger");
			log.length = 0;
			await press("Escape");
			expect(listed()).toBeNull();
			expect(linesOf("panel")).not.toBeNull();
			expect(focused()).toBe("trigger");
			await press("Escape");
			expect(linesOf("panel")).toBeNull();
			expect(log).toEqual(["select:false:escape-key", "popover:false:escape-key"]);
		});

		it("gives focus back to the button that opened it", async () => {
			const { click, listed, linesOf, focused } = await drawSelect(SelectInPopup, {
				opener: true,
			});
			await click("opener");
			expect(listed()).toEqual(["Gala", "Fuji"]);
			await click("item Fuji");
			expect(listed()).toBeNull();
			expect(focused()).toBe("opener");
			expect(linesOf("panel")).not.toBeNull();
		});
	});

	it("in a Dialog closes before it on Escape", async () => {
		const { log, click, press, listed, linesOf } = await drawSelect(SelectInPopup, {
			around: "dialog",
		});
		await click("trigger");
		expect(listed()).toEqual(["Gala", "Fuji"]);
		log.length = 0;
		await press("Escape");
		expect(listed()).toBeNull();
		expect(linesOf("panel")).not.toBeNull();
		await press("Escape");
		expect(linesOf("panel")).toBeNull();
		expect(log).toEqual(["select:false:escape-key", "dialog:false:escape-key"]);
	});
});
