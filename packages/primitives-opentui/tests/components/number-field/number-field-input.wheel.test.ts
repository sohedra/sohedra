import { describe, expect, it } from "vitest";

import { type AppProps, drawNumberField } from "../../kit/kit-number-field.js";

/** The field with focus, on a page that scrolls. */
async function draw(props: AppProps = {}) {
	const field = await drawNumberField({ defaultValue: 5, allowWheelScrub: true, ...props });
	await field.focus("input");
	const top = field.boxOf("input")[1];
	return { ...field, isScrolled: () => field.boxOf("input")[1] !== top };
}

describe("NumberField.Input with allowWheelScrub", () => {
	it("steps and commits with each turn over it, and the page around it stays", async () => {
		const { wheel, told, value, isScrolled } = await draw();
		await wheel("input", "down");
		expect(told()).toEqual(["4:wheel", "commit 4:wheel"]);
		await wheel("input", "up");
		await wheel("input", "up");
		expect(value()).toBe("6");
		expect(isScrolled()).toBe(false);
	});

	it("steps further with Shift, and less with Alt", async () => {
		const { wheel, value } = await draw();
		await wheel("input", "up", { held: { shift: true } });
		expect(value()).toBe("15");
		await wheel("input", "down", { held: { meta: true } });
		expect(value()).toBe("14.9");
	});

	it("commits nothing at a bound, and the page still stays", async () => {
		const { wheel, told, isScrolled } = await draw({ min: 5 });
		await wheel("input", "down");
		expect(told()).toEqual([]);
		expect(isScrolled()).toBe(false);
	});

	it.each([
		{ name: "without focus", props: {}, focused: "note" },
		{ name: "while it is read-only", props: { readOnly: true }, focused: "input" },
		{ name: "without `allowWheelScrub`", props: { allowWheelScrub: false }, focused: "input" },
	])("leaves the wheel to the page $name", async ({ props, focused }) => {
		const { focus, wheel, told, isScrolled } = await draw(props);
		await focus(focused);
		await wheel("input", "down");
		expect(told()).toEqual([]);
		expect(isScrolled()).toBe(true);
	});

	it("does nothing for a turn beside it, or sideways", async () => {
		const { wheel, told } = await draw();
		await wheel("input", "left");
		await wheel("input", "right");
		await wheel("label", "up");
		await wheel("input", "up", { dx: 200 });
		expect(told()).toEqual([]);
	});
});
