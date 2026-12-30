import { describe, expect, it } from "vitest";

import { drawAccordion } from "../../kit/kit-accordion.js";

describe("Accordion.Root", () => {
	it("opens one item at a time, and closes it with the next press", async () => {
		const { click, open, screen, told } = await drawAccordion();
		expect(open()).toEqual([]);
		await click("trigger Shipping");
		expect(open()).toEqual(["Shipping"]);
		await click("trigger Returns");
		expect(open()).toEqual(["Returns"]);
		expect(screen().slice(0, 3)).toEqual([
			" ▶ 1. Shipping  Edit",
			" ▼ 2. Returns  Edit",
			"  About Returns",
		]);
		await click("trigger Returns");
		expect(open()).toEqual([]);
		expect(told()).toEqual([
			"Shipping:trigger-press",
			"Returns:trigger-press",
			"none:trigger-press",
		]);
	});

	it("keeps several open with multiple, and closes them one by one", async () => {
		const { click, open, told } = await drawAccordion({
			root: { multiple: true, defaultValue: ["Shipping"] },
		});
		expect(open()).toEqual(["Shipping"]);
		await click("trigger Payment");
		expect(open()).toEqual(["Shipping", "Payment"]);
		await click("trigger Shipping");
		expect(open()).toEqual(["Payment"]);
		expect(told()).toEqual(["Shipping+Payment:trigger-press", "Payment:trigger-press"]);
	});

	it("shows the items the app has open, and only asks it for others", async () => {
		const { click, open, props, act, told } = await drawAccordion({
			value: ["Shipping"],
			keepsValue: true,
		});
		await click("trigger Returns");
		expect(open()).toEqual(["Shipping"]);
		expect(told()).toEqual(["Returns:trigger-press"]);
		props.value = ["Returns"];
		await act();
		expect(open()).toEqual(["Returns"]);
		props.value = [];
		await act();
		expect(open()).toEqual([]);
		expect(told()).toEqual([]);
	});

	it("opens nothing and closes nothing when onValueChange cancels", async () => {
		const { click, open } = await drawAccordion({
			root: {
				defaultValue: ["Shipping"],
				onValueChange: (_value, details) => details.cancel(),
			},
		});
		await click("trigger Returns");
		expect(open()).toEqual(["Shipping"]);
		await click("trigger Shipping");
		expect(open()).toEqual(["Shipping"]);
	});

	it("ignores the mouse and the keys while it is disabled, and shows what the app opens", async () => {
		const { click, focus, press, focused, open, props, act, told } = await drawAccordion({
			root: { disabled: true },
		});
		await click("trigger Shipping");
		await focus("edit Shipping");
		await press("Tab");
		expect(focused()).toBe("edit Returns");
		expect(told()).toEqual([]);
		props.value = ["Payment"];
		await act();
		expect(open()).toEqual(["Payment"]);
	});

	it("leaves the arrows, Home and End alone, in either orientation", async () => {
		for (const orientation of ["vertical", "horizontal"] as const) {
			const { focus, press, focused, told } = await drawAccordion({ root: { orientation } });
			await focus("trigger Returns");
			for (const key of ["Up", "Down", "Left", "Right", "Home", "End"] as const) {
				await press(key);
				expect(focused()).toBe("trigger Returns");
			}
			expect(told()).toEqual([]);
		}
	});

	it("draws its items again in a narrower terminal, and still opens them", async () => {
		const { act, setup, click, open } = await drawAccordion();
		await act(() => setup.resize(24, 12));
		await click("trigger Payment");
		expect(open()).toEqual(["Payment"]);
	});
});

describe("Accordion.Item", () => {
	it("tells of its own change before the accordion does", async () => {
		const heard: string[] = [];
		const { click, focus, press } = await drawAccordion({
			root: { onValueChange: (value) => void heard.push(`value ${value.join("+")}`) },
			items: [
				{
					name: "Shipping",
					item: {
						onOpenChange: (open, { reason, event }) =>
							void heard.push(
								`${open}:${reason}:${event && "name" in event ? event.name : "mouse"}`,
							),
					},
				},
				{ name: "Returns" },
			],
		});
		await click("trigger Shipping");
		await focus("trigger Shipping");
		await press("Enter");
		expect(heard).toEqual([
			"true:trigger-press:mouse",
			"value Shipping",
			"false:trigger-press:return",
			"value ",
		]);
	});

	it("stays as it is when its onOpenChange cancels, which the accordion never hears of", async () => {
		const { click, open, told } = await drawAccordion({
			items: [
				{ name: "Shipping", item: { onOpenChange: (_open, details) => details.cancel() } },
				{ name: "Returns" },
			],
		});
		await click("trigger Shipping");
		expect(open()).toEqual([]);
		expect(told()).toEqual([]);
	});

	it("ignores the user while it is disabled, and leaves the others alone", async () => {
		const { click, press, focus, focused, open, linesOf, told } = await drawAccordion({
			items: [{ name: "Shipping" }, { name: "Returns", item: { disabled: true } }],
		});
		await click("trigger Returns");
		expect(told()).toEqual([]);
		await focus("edit Shipping");
		await press("Tab");
		expect(focused()).toBe("edit Returns");
		await click("trigger Shipping");
		expect(open()).toEqual(["Shipping"]);
		expect(linesOf("trigger Returns")).toEqual(["▶ 2. Returns"]);
	});

	it("opens alone without a value of its own", async () => {
		const item = { value: undefined };
		const { click, open } = await drawAccordion({
			items: [
				{ name: "Shipping", item },
				{ name: "Returns", item },
			],
		});
		await click("trigger Shipping");
		expect(open()).toEqual(["Shipping"]);
		await click("trigger Returns");
		expect(open()).toEqual(["Returns"]);
	});

	it("knows its place as items come, go and move, and stays open meanwhile", async () => {
		const { click, props, act, linesOf, open } = await drawAccordion();
		await click("trigger Returns");
		props.items = [{ name: "Payment" }, { name: "Contact" }, { name: "Returns" }];
		await act();
		expect(linesOf("trigger Payment")).toEqual(["▶ 1. Payment"]);
		expect(linesOf("trigger Contact")).toEqual(["▶ 2. Contact"]);
		expect(linesOf("trigger Returns")).toEqual(["▼ 3. Returns"]);
		expect(open()).toEqual(["Returns"]);
	});
});
