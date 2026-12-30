import { describe, expect, it, vi } from "vitest";

import { type AppProps, drawSlider } from "../../kit/kit-slider.js";

const two = { defaultValue: [20, 60], thumbs: [{}, {}] };
const tooLoud = (value: unknown) => (Number([value].flat().at(-1)) > 80 ? "Too loud" : null);

/** The slider, which knows a moment after a blur whether focus went to another thumb. */
async function draw(props: AppProps = {}) {
	const slider = await drawSlider({ defaultValue: 50, ...props });
	return { ...slider, settle: () => slider.act(() => new Promise((done) => setTimeout(done, 5))) };
}

describe("Slider in a Field", () => {
	it("is focused, then touched, and dirty while its value isn't the first", async () => {
		const { focus, press, settle, says } = await draw();
		expect(says()).toEqual(["-"]);
		await focus("thumb 0");
		expect(says()).toEqual(["focused"]);
		await press("Right");
		expect(says()).toEqual(["focused", "touched", "dirty"]);
		await press("Left");
		await focus("note");
		await settle();
		expect(says()).toEqual(["touched"]);
	});

	it("stays focused as focus goes from one thumb to the other, and is validated after both", async () => {
		const validate = vi.fn(tooLoud);
		const { focus, press, settle, says } = await draw({
			...two,
			field: { name: "level", validationMode: "onBlur", validate },
		});
		await focus("thumb 0");
		await press("Tab");
		await settle();
		expect(says()).toEqual(["focused"]);
		expect(validate).not.toHaveBeenCalled();
		await press("Tab");
		await settle();
		expect(says()).toEqual(["touched", "valid"]);
		expect(validate).toHaveBeenCalledExactlyOnceWith([20, 60], expect.anything());
	});

	it("is dirty while one value of a range isn't its first", async () => {
		const { focus, press, says } = await draw(two);
		await focus("thumb 1");
		await press("Right");
		expect(says()).toContain("dirty");
		await press("Left");
		expect(says()).not.toContain("dirty");
	});

	it.each([
		{ name: "is disabled", change: { disabled: true } },
		{ name: "loses the thumb", change: { thumbs: [] } },
		{ name: "goes", change: { mounted: false } },
	])("lets go of the field's focus when it $name", async ({ change }) => {
		const { props, act, focus, settle, says } = await draw();
		await focus("thumb 0");
		Object.assign(props, change);
		await act();
		await settle();
		expect(says()).not.toContain("focused");
	});

	it.each([
		{ name: "going", change: { mounted: false }, words: ["-"] },
		{ name: "being disabled", change: { disabled: true }, words: ["-"] },
	])("isn't touched by $name", async ({ change, words }) => {
		const { props, act, focus, settle, says } = await draw();
		await focus("thumb 0");
		Object.assign(props, change);
		await act();
		await settle();
		expect(says()).toEqual(words);
	});

	describe("is validated", () => {
		it("on each change with onChange, by the mouse, a key and the app", async () => {
			const { props, act, click, focus, press, linesOf } = await draw({
				value: 50,
				field: { name: "level", validationMode: "onChange", validate: tooLoud },
			});
			await click("control", 10);
			expect(linesOf("error")).toEqual(["Too loud"]);
			await focus("thumb 0");
			await press("Home");
			expect(linesOf("error")).toBeNull();
			props.value = 90;
			await act();
			expect(linesOf("error")).toEqual(["Too loud"]);
		});

		it("on submit, which gives the thumb focus, and then on each change", async () => {
			const { click, press, focused, linesOf, told } = await draw({
				defaultValue: 81,
				field: { name: "level", validate: tooLoud },
			});
			await click("submit");
			expect(linesOf("error")).toEqual(["Too loud"]);
			expect(focused()).toBe("thumb 0");
			expect(told()).toEqual([]);
			await press("Left");
			expect(linesOf("error")).toBeNull();
		});
	});

	describe("a press on a label", () => {
		it.each(["label", "own label"])("focuses the only thumb, by the %s", async (label) => {
			const { click, press, focused, shown } = await draw();
			await click(label, 0);
			expect(focused()).toBe("thumb 0");
			await press("Right");
			expect(shown()).toBe("51");
		});

		it.each(["label", "own label"])("focuses none of a range's, by the %s", async (label) => {
			const { click, focused } = await draw(two);
			await click(label, 0);
			expect(focused()).toBeNull();
		});
	});

	it.each([
		{ name: "its Field", props: { field: { disabled: true } } },
		{ name: "its Fieldset", props: { fieldset: { disabled: true } } },
		{
			name: "a Fieldset, without a Field",
			props: { fieldset: { disabled: true }, inField: false },
		},
	])("is disabled by $name", async ({ props }) => {
		const { bar, click, focus, press, told } = await draw(props);
		expect(bar()).toBe("=====x.....");
		await click("control", 8);
		await focus("thumb 0");
		await press("Right");
		expect(told()).toEqual([]);
	});
});

describe("Slider in a Form", () => {
	it.each([
		{ name: "a number", props: { field: { name: "level" }, name: "own" }, sent: { level: 50 } },
		{ name: "a list, for a range", props: two, sent: { level: [20, 60] } },
		{
			name: "its own name, without one of the Field",
			props: { field: {}, name: "own" },
			sent: { own: 50 },
		},
	])("is submitted as $name", async ({ props, sent }) => {
		const { click, told } = await draw(props);
		await click("submit");
		expect(told()).toEqual([`submit:${JSON.stringify({ ...sent, note: "" })}`]);
	});

	it("isn't submitted while it is disabled", async () => {
		const { click, told } = await draw({ disabled: true });
		await click("submit");
		expect(told()).toEqual(['submit:{"note":""}']);
	});

	it("shows the Form's errors for it until its value changes", async () => {
		const { click, linesOf } = await draw({ form: { errors: { level: "Not at night" } } });
		expect(linesOf("error")).toEqual(["Not at night"]);
		await click("control", 2);
		expect(linesOf("error")).toBeNull();
	});

	it.each([
		{ name: "value", props: {}, shown: "50" },
		{ name: "values", props: two, shown: "20 – 60" },
	])(
		"goes back to its default $name on a reset, without telling the app",
		async ({ props, shown }) => {
			const slider = await draw(props);
			await slider.click("control", 9);
			slider.told();
			await slider.click("reset");
			expect(slider.shown()).toBe(shown);
			expect(slider.says()).not.toContain("dirty");
			expect(slider.told()).toEqual([]);
		},
	);
});
