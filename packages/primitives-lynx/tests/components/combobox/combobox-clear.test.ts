import { fireEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { startTransitions } from "../../kit/kit-animations.js";
import {
	byId,
	chips,
	classesOf,
	drawDesktop,
	drawPhone,
	highlighted,
	isShown,
	selected,
	tap,
	type,
	typed,
} from "../../kit/kit-combobox.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

describe("Combobox.Clear", () => {
	it("comes with a value, which it takes away with the text", async () => {
		const { log } = await drawPhone();
		expect(isShown("clear")).toBe(false);
		await type("be");
		expect(isShown("clear")).toBe(false);
		await tap("Berlin");
		await later();
		log.length = 0;
		await tap("clear");
		await later();
		expect([typed(), isShown("clear"), log]).toEqual(["", false, ["null clear-press"]]);
	});

	it("takes several values away at once, and what was typed", async () => {
		const { log } = await drawPhone({ multiple: true, defaultValue: ["Athens", "Berlin"] });
		await type("bo");
		await tap("clear");
		expect([chips(), typed(), log.at(-1)]).toEqual([[], "", "[] clear-press"]);
	});

	it("leaves an open list open, without a highlight", async () => {
		const { desktop } = await drawDesktop({ defaultValue: "Berlin" });
		await desktop.click(byId("input"));
		await later();
		expect(highlighted()).toEqual(["Berlin"]);
		await desktop.click(byId("clear"));
		await later();
		expect([isShown("popup"), selected(), highlighted()]).toEqual([true, [], []]);
	});

	it.each([
		{ where: "beside the popup", isInside: false, control: "input" },
		{ where: "in the closed popup", isInside: true, control: "trigger" },
	])("gives the $control a desktop's focus, with the input $where", async (props) => {
		const { desktop } = await drawDesktop({ isInside: props.isInside, defaultValue: "Berlin" });
		await desktop.focus(byId("save"));
		await desktop.click(byId("clear"));
		await later();
		expect([isShown("popup"), desktop.focused]).toEqual([false, props.control]);
	});

	it("leaves an open popup's input its focus", async () => {
		const { desktop } = await drawDesktop({ isInside: true, defaultValue: "Berlin" });
		await desktop.press("Enter");
		await later();
		await desktop.click(byId("clear"));
		await later();
		expect([isShown("popup"), desktop.focused]).toEqual([true, "input"]);
	});

	it("stays without a value where the app keeps it, and says so", async () => {
		await drawPhone({ clear: { keepMounted: true } });
		expect(classesOf("clear")).not.toContain("ui-visible");
		await tap("input");
		await tap("Berlin");
		await later();
		expect(classesOf("clear")).toContain("ui-visible");
	});

	it("goes once its transition out has ended", async () => {
		await drawPhone({ defaultValue: "Berlin" });
		startTransitions();
		await tap("clear");
		await later();
		expect(classesOf("clear")).toContain("ui-ending-style");
		await fireEvent(byId("clear"), "transitionend");
		expect(isShown("clear")).toBe(false);
	});

	it.each([{ disabled: true }, { readOnly: true }, { clear: { disabled: true } }])(
		"clears nothing with %o",
		async (props) => {
			const { log } = await drawPhone({ defaultValue: "Berlin", ...props });
			await tap("clear");
			expect([typed(), log]).toEqual(["Berlin", []]);
		},
	);

	it("leaves the focus where it is in a read-only combobox", async () => {
		const { desktop } = await drawDesktop({ defaultValue: "Berlin", readOnly: true });
		await desktop.focus(byId("save"));
		await desktop.click(byId("clear"));
		await later();
		expect([typed(), desktop.focused]).toEqual(["Berlin", "save"]);
	});

	it("leaves the value when the app refuses the change", async () => {
		await drawPhone({
			isInside: true,
			defaultValue: "Berlin",
			onValueChange: (_value, details) => details.cancel(),
		});
		await tap("clear");
		expect(byId("value").text).toBe("Berlin");
	});

	it("shows an x of its own", async () => {
		await drawPhone({ defaultValue: "Berlin" });
		expect(byId("clear").text).toBe("x");
	});
});
