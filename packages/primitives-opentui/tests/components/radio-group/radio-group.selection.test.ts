import { describe, expect, it } from "vitest";

import { drawRadios } from "../../kit/kit-radio-group.js";

const PRICES = [{ euros: 5 }, { euros: 9 }];

describe("RadioGroup", () => {
	it("chooses the radio that is clicked, or whose label is, and tells the app once", async () => {
		const { app, log, click, chosen } = await drawRadios();
		expect(chosen()).toEqual([]);
		await click("medium");
		expect(chosen()).toEqual(["medium"]);
		expect(app.heldValue()).toBe("medium");
		await click("large label", 6);
		expect(chosen()).toEqual(["large"]);
		await click("large");
		expect(log).toEqual(['"medium":none', '"large":none']);
	});

	it("chooses the focused radio with Space, and not with Enter", async () => {
		const { log, focus, press, chosen } = await drawRadios();
		await focus("medium");
		await press("Enter");
		expect(log).toEqual([]);
		await press("Space");
		expect(chosen()).toEqual(["medium"]);
	});

	it("starts with defaultValue, and with the app's value over that", async () => {
		const group = { defaultValue: "small" };
		expect((await drawRadios({ group })).chosen()).toEqual(["small"]);
		expect((await drawRadios({ group, value: "large" })).chosen()).toEqual(["large"]);
	});

	it.each([undefined, null])("follows the app, also to %s, without telling it", async (none) => {
		const { props, act, log, chosen } = await drawRadios({ value: "small" });
		props.value = "large";
		await act();
		expect(chosen()).toEqual(["large"]);
		props.value = none;
		await act();
		expect(chosen()).toEqual([]);
		expect(log).toEqual([]);
	});

	it("stays as it is while the app refuses: by cancel, by its binding, or by the press", async () => {
		const { props, act, click, chosen, fieldSays } = await drawRadios({
			value: "small",
			group: { onValueChange: (_next, details) => details.cancel() },
		});
		await click("large");
		expect(chosen()).toEqual(["small"]);
		expect(fieldSays()).toBe("focused filled");
		props.group = {};
		props.accepts = () => false;
		await act();
		await click("large");
		expect(chosen()).toEqual(["small"]);
		props.accepts = () => true;
		props.sizes = [
			{ label: "small" },
			{ label: "large", onPress: (event) => event.preventSohedraHandler() },
		];
		await act();
		await click("large");
		expect(chosen()).toEqual(["small"]);
	});

	it("takes any value, and gives the very object to an app that holds it itself", async () => {
		const { props, click, chosen } = await drawRadios({
			value: PRICES[0],
			accepts: () => false,
			group: { onValueChange: (next) => void (props.value = next) },
			sizes: PRICES.map((value) => ({ label: `${value.euros} euros`, value })),
		});
		expect(chosen()).toEqual(["5 euros"]);
		await click("9 euros");
		expect(props.value).toBe(PRICES[1]);
		expect(chosen()).toEqual(["9 euros"]);
	});

	describe("disabled", () => {
		it.each([
			{ by: "itself", props: { group: { disabled: true } } },
			{ by: "its field", props: { field: { disabled: true } } },
		])("by $by has no radio that can be chosen or focused", async ({ props }) => {
			const { log, linesOf, click, press, focus, focused } = await drawRadios({
				...props,
				value: "small",
			});
			expect(linesOf("small says")).toEqual(["on disabled"]);
			await click("large");
			await click("large label", 6);
			expect(log).toEqual([]);
			await focus("before");
			await press("Tab");
			expect(focused()).toBe("after");
		});

		it("one radio, or its Field.Item, leaves the others", async () => {
			const { log, click } = await drawRadios({
				sizes: [
					{ label: "small", disabled: true },
					{ label: "medium", itemDisabled: true },
					{ label: "large" },
				],
			});
			for (const id of ["small", "medium", "medium label", "large"]) {
				await click(id);
			}
			expect(log).toEqual(['"large":none']);
		});
	});

	it("moves its focus and never its choice while it is read-only", async () => {
		const { log, click, focus, press, focused, linesOf } = await drawRadios({
			value: "small",
			group: { readOnly: true },
		});
		await click("large");
		await focus("small");
		await press("Down");
		await press("Space");
		expect(focused()).toBe("medium");
		expect(linesOf("small says")).toEqual(["on read-only"]);
		expect(log).toEqual([]);
	});
});
