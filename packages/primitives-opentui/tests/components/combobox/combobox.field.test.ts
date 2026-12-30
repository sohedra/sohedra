import type { ComponentProps } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { drawScreen } from "../../kit/kit-screen.svelte.js";
import ComboboxInForm from "./fixtures/combobox-in-form.svelte";

type FormProps = ComponentProps<typeof ComboboxInForm>;
const PLACES = [{ inside: false }, { inside: true }];
const soldOut = (value: unknown) => (value === "Large" ? "Sold out" : null);

/** The form, with the words the field and the trigger show of themselves. */
async function draw(props: FormProps = {}) {
	const screen = await drawScreen(ComboboxInForm, props, { width: 60, height: 20 });
	const { click, linesOf } = screen;
	const says = (id: string) => linesOf(id)?.join(" ").split(" ") ?? [];
	return {
		...screen,
		fieldSays: () => says("field says"),
		triggerSays: () => says("trigger says"),
		choose: async (name: string) => {
			await click("trigger");
			await click(`item ${name}`);
		},
	};
}

describe("Combobox in a Field", () => {
	it.each([
		{ inside: false, control: "input" },
		{ inside: true, control: "trigger" },
	])(
		"is focused from its $control into its popup, and touched once focus has left both",
		async ({ inside, control }) => {
			const { focus, press, focused, fieldSays, triggerSays } = await draw({ inside, extra: true });
			await focus(control);
			expect(fieldSays()).toEqual(["focused"]);
			await press("Down");
			await press("Tab");
			expect(focused()).toBe("extra");
			expect(fieldSays()).toEqual(["focused"]);
			await press("Escape");
			expect(fieldSays()).toEqual(["focused"]);
			await focus("note");
			expect(fieldSays()).toEqual(["touched"]);
			expect(triggerSays()).toEqual(["touched"]);
		},
	);

	it("stays focused as focus goes from its input to a chip", async () => {
		const { focus, press, focused, fieldSays } = await draw({
			chips: true,
			root: { multiple: true },
			value: ["Small"],
		});
		await focus("input");
		await press("Left");
		expect(focused()).toBe("chip Small");
		expect(fieldSays()).toEqual(["focused", "filled"]);
	});

	it("is dirty while its value isn't the first one, and not for a text typed", async () => {
		const { choose, focus, type, press, fieldSays } = await draw({
			root: { defaultValue: "Small" },
		});
		await focus("input");
		await type("x");
		expect(fieldSays()).not.toContain("dirty");
		await press("Escape");
		await choose("Large");
		expect(fieldSays()).toContain("dirty");
		await choose("Small");
		expect(fieldSays()).not.toContain("dirty");
	});

	it("is filled once an item is chosen, or some of several", async () => {
		const { choose, triggerSays } = await draw();
		expect(triggerSays()).toEqual(["-"]);
		await choose("Small");
		expect(triggerSays()).toContain("filled");
		const several = await draw({ root: { multiple: true, defaultValue: ["Small"] } });
		expect(several.triggerSays()).toEqual(["filled"]);
		await several.choose("Small");
		expect(several.triggerSays()).not.toContain("filled");
	});

	it.each([
		{ name: "is disabled", change: { root: { disabled: true } } },
		{ name: "goes", change: { mounted: false } },
	])("lets go of its focus when it $name", async ({ change }) => {
		for (const { inside } of PLACES) {
			const { props, act, focus, fieldSays } = await draw({ inside });
			await focus(inside ? "trigger" : "input");
			expect(fieldSays()).toContain("focused");
			Object.assign(props, change);
			await act();
			expect(fieldSays()).not.toContain("focused");
		}
	});

	describe("is validated", () => {
		it("on each choice with onChange, and shows the error", async () => {
			const { choose, fieldSays, triggerSays, linesOf } = await draw({
				field: { validationMode: "onChange", validate: soldOut },
			});
			await choose("Large");
			expect(fieldSays()).toContain("invalid");
			expect(triggerSays()).toContain("invalid");
			expect(linesOf("error")).toEqual(["Sold out"]);
			await choose("Small");
			expect(fieldSays()).toContain("valid");
			expect(linesOf("error")).toBeNull();
		});

		it.each([
			{ inside: false, control: "input" },
			{ inside: true, control: "trigger" },
		])(
			"with onBlur once focus leaves it, not when it goes into the popup, inside=$inside",
			async ({ inside, control }) => {
				const validate = vi.fn(() => "Sold out");
				const { focus, press, linesOf } = await draw({
					inside,
					extra: true,
					field: { validationMode: "onBlur", validate },
				});
				await focus(control);
				await press("Down");
				await press("Tab");
				expect(validate).not.toHaveBeenCalled();
				await press("Tab");
				expect(validate).toHaveBeenCalledOnce();
				expect(linesOf("error")).toEqual(["Sold out"]);
			},
		);

		it("on submit, and then on each choice, with the item chosen and not its text", async () => {
			const sizes = [
				{ value: "s", label: "Small" },
				{ value: "l", label: "Large" },
			];
			const validate = vi.fn((size: unknown) =>
				(size as { value: string }).value === "l" ? "Sold out" : null,
			);
			const { choose, click, linesOf } = await draw({
				items: sizes,
				field: { name: "size", validate },
			});
			await choose("Large");
			expect(validate).not.toHaveBeenCalled();
			await click("submit");
			expect(linesOf("error")).toEqual(["Sold out"]);
			await choose("Small");
			expect(linesOf("error")).toBeNull();
		});
	});

	it.each([
		{ inside: false, control: "input" },
		{ inside: true, control: "trigger" },
	])("gives its $control focus for a press on the Field.Label", async ({ inside, control }) => {
		const { click, focused, linesOf } = await draw({ inside });
		await click("label");
		expect(focused()).toBe(control);
		expect(linesOf("popup")).toBeNull();
	});

	it.each([
		{ name: "its Field", props: { field: { disabled: true } } },
		{ name: "its Fieldset", props: { fieldset: { disabled: true } } },
		{ name: "a Fieldset alone", props: { fieldset: { disabled: true }, inField: false } },
	])("is disabled by $name", async ({ props }) => {
		const { log, click, focus, press, linesOf, triggerSays } = await draw(props);
		expect(triggerSays()).toContain("disabled");
		await click("trigger");
		await click("input");
		await focus("input");
		await press("Down");
		expect(linesOf("popup")).toBeNull();
		expect(log).toEqual([]);
	});
});
