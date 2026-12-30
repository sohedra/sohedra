import type { ComponentProps } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { drawSelect } from "../../kit/kit-select.svelte.js";
import SelectInForm from "./fixtures/select-in-form.svelte";

type FormProps = ComponentProps<typeof SelectInForm>;

/** The form, with the words the field and the trigger show of themselves. */
async function draw(props: FormProps = {}) {
	const select = await drawSelect(SelectInForm, props, { width: 60, height: 20 });
	const says = (id: string) => select.linesOf(id)?.join(" ").split(" ") ?? [];
	return {
		...select,
		fieldSays: () => says("field says"),
		triggerSays: () => says("trigger says"),
		/** Opens the select with a click and chooses the item `name`. */
		choose: async (name: string) => {
			await select.click("trigger");
			await select.click(`item ${name}`);
		},
	};
}

const AB = ["a", "b"].map((value) => ({ value, label: value.toUpperCase() }));

describe("Select in a Field", () => {
	it("is focused from its trigger into its popup, and touched once focus has left both", async () => {
		const { focus, press, fieldSays, triggerSays } = await draw();
		await focus("trigger");
		expect(fieldSays()).toEqual(["focused"]);
		await press("Enter");
		expect(fieldSays()).toEqual(["focused"]);
		await press("Escape");
		expect(fieldSays()).toEqual(["focused"]);
		await focus("note");
		expect(fieldSays()).toEqual(["touched"]);
		expect(triggerSays()).toEqual(["touched"]);
	});

	it("is touched and focused after a press outside, which leaves focus on the trigger", async () => {
		const { click, press, focused, fieldSays } = await draw();
		await click("trigger");
		expect(fieldSays()).toEqual(["focused"]);
		await click("submit");
		expect(focused()).toBe("trigger");
		expect(fieldSays()).toEqual(["focused", "touched"]);
		await press("Tab");
		expect(fieldSays()).toEqual(["touched"]);
	});

	it("is dirty while its value isn't the first one", async () => {
		const { choose, fieldSays } = await draw({ root: { defaultValue: "s" } });
		await choose("Large");
		expect(fieldSays()).toContain("dirty");
		await choose("Small");
		expect(fieldSays()).not.toContain("dirty");
	});

	describe("is filled", () => {
		it("once an item is chosen", async () => {
			const { choose, triggerSays } = await draw();
			expect(triggerSays()).not.toContain("filled");
			await choose("Small");
			expect(triggerSays()).toContain("filled");
		});

		it("with a default value", async () => {
			const { triggerSays } = await draw({ root: { defaultValue: "s" } });
			expect(triggerSays()).toEqual(["filled"]);
		});

		it.each([
			{ name: "an empty string", props: { value: "" } },
			{
				name: "an object whose text is empty",
				props: {
					value: { id: 1 },
					root: { itemToStringValue: () => "", itemToStringLabel: () => "One" },
				},
			},
		])("not with $name", async ({ props }) => {
			const { triggerSays } = await draw(props);
			expect(triggerSays()).toEqual(["-"]);
		});

		it.each([{ defaultValue: undefined }, { defaultValue: [] }])(
			"with several only while items are chosen, from $defaultValue",
			async ({ defaultValue }) => {
				const { click, triggerSays } = await draw({ root: { multiple: true, defaultValue } });
				expect(triggerSays()).not.toContain("filled");
				await click("trigger");
				await click("item Small");
				expect(triggerSays()).toContain("filled");
				await click("item Small");
				expect(triggerSays()).not.toContain("filled");
			},
		);
	});

	describe("with several", () => {
		it("is clean again once the first list is back", async () => {
			const { click, fieldSays } = await draw({
				root: { multiple: true, defaultValue: ["a"] },
				items: AB,
			});
			await click("trigger");
			await click("item B");
			expect(fieldSays()).toContain("dirty");
			await click("item B");
			expect(fieldSays()).not.toContain("dirty");
		});

		it("compares objects with isItemEqualToValue", async () => {
			const { click, fieldSays } = await draw({
				root: {
					multiple: true,
					defaultValue: [{ id: "a" }],
					itemToStringLabel: (item) => (item as { id: string }).id,
					isItemEqualToValue: (a, b) => (a as { id: string }).id === (b as { id: string }).id,
				},
				items: AB.map(({ value, label }) => ({ value: { id: value }, label })),
			});
			await click("trigger");
			await click("item A");
			expect(fieldSays()).toContain("dirty");
			await click("item A");
			expect(fieldSays()).not.toContain("dirty");
		});

		it("is dirty with the same items in another order", async () => {
			const { click, fieldSays } = await draw({
				root: { multiple: true, defaultValue: ["a", "b"] },
				items: AB,
			});
			await click("trigger");
			await click("item A");
			await click("item A");
			expect(fieldSays()).toContain("dirty");
		});
	});

	describe("lets go of its focus", () => {
		it("when it is disabled, and takes none then", async () => {
			const { props, act, focus, fieldSays } = await draw();
			await focus("trigger");
			props.root = { disabled: true };
			await act();
			expect(fieldSays()).not.toContain("focused");
			await focus("trigger");
			expect(fieldSays()).not.toContain("focused");
		});

		it("when it goes", async () => {
			const { props, act, focus, fieldSays } = await draw();
			await focus("trigger");
			props.mounted = false;
			await act();
			expect(fieldSays()).not.toContain("focused");
		});
	});

	describe("is validated", () => {
		it("on each choice with onChange, by the mouse and by a key", async () => {
			const { choose, focus, press, fieldSays, triggerSays, linesOf } = await draw({
				field: {
					validationMode: "onChange",
					validate: (value) => (value === "l" ? "Sold out" : null),
				},
			});
			await choose("Large");
			expect(fieldSays()).toContain("invalid");
			expect(triggerSays()).toContain("invalid");
			expect(linesOf("error")).toEqual(["Sold out"]);
			await focus("trigger");
			await press("Down");
			await press("Up");
			await press("Enter");
			expect(fieldSays()).toContain("valid");
			expect(triggerSays()).toContain("valid");
			expect(linesOf("error")).toBeNull();
		});

		it("once more with onChange when the app changes the value", async () => {
			const validate = vi.fn((value: unknown) => (value === "l" ? "Sold out" : null));
			const { props, act, linesOf } = await draw({
				value: "s",
				field: { validationMode: "onChange", validate },
			});
			validate.mockClear();
			props.value = "l";
			await act();
			expect(validate).toHaveBeenCalledExactlyOnceWith("l", expect.anything());
			expect(linesOf("error")).toEqual(["Sold out"]);
		});

		it("with onBlur once focus leaves the select, not when it goes into the popup", async () => {
			const validate = vi.fn(() => "Sold out");
			const { focus, press, fieldSays, linesOf } = await draw({
				field: { validationMode: "onBlur", validate },
			});
			await focus("trigger");
			await press("Enter");
			await press("Down");
			expect(validate).not.toHaveBeenCalled();
			expect(fieldSays()).toEqual(["focused"]);
			await press("Tab");
			expect(validate).toHaveBeenCalledTimes(1);
			expect(fieldSays()).toEqual(["touched", "invalid"]);
			expect(linesOf("error")).toEqual(["Sold out"]);
		});

		it("on submit, and then on each choice", async () => {
			const { click, choose, linesOf } = await draw({
				field: {
					name: "size",
					validate: (value) => (value === "m" ? null : "Only medium is left"),
				},
			});
			await choose("Small");
			expect(linesOf("error")).toBeNull();
			await click("submit");
			expect(linesOf("error")).toEqual(["Only medium is left"]);
			await choose("Medium");
			expect(linesOf("error")).toBeNull();
			await choose("Large");
			expect(linesOf("error")).toEqual(["Only medium is left"]);
		});

		it("with the object chosen, not its text", async () => {
			const validate = vi.fn(() => null);
			const sizes = [{ id: "s" }, { id: "m" }];
			const { focus, press } = await draw({
				field: { validationMode: "onBlur", validate },
				root: {
					defaultValue: sizes[1],
					itemToStringLabel: (item) => (item as { id: string }).id,
					itemToStringValue: (item) => (item as { id: string }).id,
				},
				items: sizes.map((value) => ({ value, label: value.id })),
			});
			await focus("trigger");
			await press("Tab");
			expect(validate).toHaveBeenCalledExactlyOnceWith(sizes[1], expect.anything());
		});
	});

	it.each([
		{ name: "", props: {} },
		{ name: " of a Root with an id", props: { root: { id: "size" }, trigger: { id: undefined } } },
	])(
		"gets focus from a press on its Field.Label$name, and the next key opens it",
		async ({ props }) => {
			const { click, press, listed, focused } = await draw(props);
			await click("label");
			expect(focused()).toBe("root" in props ? "size" : "trigger");
			expect(listed()).toBeNull();
			await press("Enter");
			expect(listed()).toEqual(["›Small", "Medium", "Large"]);
		},
	);

	it.each([
		{ name: "its Field", props: { field: { disabled: true } } },
		{ name: "its Fieldset", props: { fieldset: { disabled: true } } },
		{
			name: "a Fieldset, without a Field",
			props: { fieldset: { disabled: true }, inField: false },
		},
	])("is disabled by $name", async ({ props }) => {
		const { click, focus, press, listed, triggerSays } = await draw(props);
		expect(triggerSays()).toContain("disabled");
		await click("trigger");
		await focus("trigger");
		await press("Enter");
		expect(listed()).toBeNull();
	});

	it("isn't disabled by an enabled Field and Fieldset", async () => {
		const { click, listed, triggerSays } = await draw({ field: { disabled: false } });
		expect(triggerSays()).toEqual(["-"]);
		await click("trigger");
		expect(listed()).not.toBeNull();
	});
});
