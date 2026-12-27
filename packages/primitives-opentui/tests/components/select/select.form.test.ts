import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import { drawSelect } from "../../kit/kit-select.svelte.js";
import SelectInForm from "./fixtures/select-in-form.svelte";

type FormProps = ComponentProps<typeof SelectInForm>;

async function draw(props: FormProps = {}) {
	const select = await drawSelect(SelectInForm, props, { width: 60, height: 20 });
	return {
		...select,
		/** Presses the form's button: the values it submitted, or `null` when it was kept from it. */
		submit: async (): Promise<Record<string, unknown> | null> => {
			select.log.length = 0;
			await select.click("submit");
			const last = select.log.find((entry) => entry.startsWith("submit:"));
			return last ? (JSON.parse(last.slice("submit:".length)) as Record<string, unknown>) : null;
		},
		choose: async (name: string) => {
			await select.click("trigger");
			await select.click(`item ${name}`);
		},
	};
}

const several = { multiple: true };
const COUNTRIES = [
	{ code: "US", name: "United States" },
	{ code: "CA", name: "Canada" },
];
const byCode = {
	itemToStringLabel: (item: unknown) => (item as { name: string }).name,
	itemToStringValue: (item: unknown) => (item as { code: string }).code,
};

describe("Select in a Form", () => {
	describe("is submitted", () => {
		it("under the Field's name, over its own", async () => {
			const { submit } = await draw({
				field: { name: "size" },
				root: { name: "own", defaultValue: "m" },
			});
			expect(await submit()).toMatchObject({ size: "m" });
			expect(await submit()).not.toHaveProperty("own");
		});

		it("under its own name in a Field without one", async () => {
			const { submit } = await draw({ field: {}, root: { name: "own", defaultValue: "m" } });
			expect(await submit()).toMatchObject({ own: "m" });
		});

		it.each([
			{ name: "the values chosen", value: ["s", "l"], submitted: ["s", "l"] },
			{ name: "a value twice", value: ["s", "s"], submitted: ["s", "s"] },
			{ name: "an empty list", value: [], submitted: [] },
		])("as a list with several: $name", async ({ value, submitted }) => {
			const { submit } = await draw({ root: several, value });
			expect(await submit()).toMatchObject({ size: submitted });
		});

		it("as the text itemToStringValue gives an object", async () => {
			const { submit } = await draw({ value: COUNTRIES[1], root: byCode });
			expect(await submit()).toMatchObject({ size: "CA" });
		});

		it("as the texts of each object of a list, never of the list itself", async () => {
			const { submit } = await draw({ value: COUNTRIES, root: { ...several, ...byCode } });
			expect(await submit()).toMatchObject({ size: ["US", "CA"] });
		});

		it("as the `value` of an object that has a label and a value", async () => {
			const { submit, linesOf } = await draw({ value: { value: "CA", label: "Canada" } });
			expect(linesOf("value")).toEqual(["Canada"]);
			expect(await submit()).toMatchObject({ size: "CA" });
		});

		it("as its value while its item is filtered out, and never as the text typed", async () => {
			const { app, log, act, click, type, listed } = await draw({ filters: true, value: "s" });
			await click("trigger");
			await type("lar");
			expect(listed()?.join(" ")).not.toContain("Small");
			await act(app.submit);
			expect(log.at(-1)).toBe('submit:{"size":"s","note":""}');
		});

		it("not while it is disabled", async () => {
			const { submit } = await draw({ root: { disabled: true, defaultValue: "m" } });
			expect(await submit()).not.toHaveProperty("size");
		});
	});

	it("isn't submitted by the keys that open it, choose and close it", async () => {
		const { log, focus, press } = await draw();
		await focus("trigger");
		for (const key of ["Enter", "Down", "Enter", "Space", "Escape"] as const) {
			await press(key);
		}
		expect(log).toEqual(['"m":item-press']);
	});

	it("isn't submitted by Enter in its search field with nothing highlighted", async () => {
		const { log, click, type, press, focused } = await draw({ filters: true });
		await click("trigger");
		await type("zz");
		await press("Enter");
		expect(focused()).toBe("input");
		expect(log).toEqual([]);
	});

	describe("while it is required", () => {
		it("keeps the form from being submitted without a value, says so and takes focus", async () => {
			const { submit, choose, linesOf, focused } = await draw({ root: { required: true } });
			expect(await submit()).toBeNull();
			expect(linesOf("error")).not.toBeNull();
			expect(focused()).toBe("trigger");
			await choose("Small");
			expect(linesOf("error")).toBeNull();
			expect(await submit()).toMatchObject({ size: "s" });
		});

		it("needs one item of several", async () => {
			const { submit, click, press } = await draw({ root: { ...several, required: true } });
			expect(await submit()).toBeNull();
			await click("trigger");
			await click("item Large");
			await press("Escape");
			expect(await submit()).toMatchObject({ size: ["l"] });
		});

		it("lets the form go without a value while it is read-only", async () => {
			const { submit } = await draw({ root: { required: true, readOnly: true } });
			expect(await submit()).not.toBeNull();
		});
	});

	it("shows the Form's errors for it until an item is chosen", async () => {
		const { choose, linesOf } = await draw({ form: { errors: { size: "Sold out" } } });
		expect(linesOf("error")).toEqual(["Sold out"]);
		expect(linesOf("trigger says")).toEqual(["invalid"]);
		await choose("Medium");
		expect(linesOf("error")).toBeNull();
	});

	describe("on a reset", () => {
		it("goes back to its default value without telling the app", async () => {
			const { log, choose, click, linesOf } = await draw({ root: { defaultValue: "s" } });
			await choose("Large");
			expect(linesOf("value")).toEqual(["l"]);
			log.length = 0;
			await click("reset");
			expect(linesOf("value")).toEqual(["s"]);
			expect(log).toEqual([]);
		});

		it("goes back to its default list", async () => {
			const { click, press, linesOf, log } = await draw({
				root: { ...several, defaultValue: ["s", "m"] },
			});
			await click("trigger");
			await click("item Small");
			await click("item Large");
			await press("Escape");
			expect(linesOf("value")).toEqual(["m, l"]);
			log.length = 0;
			await click("reset");
			expect(linesOf("value")).toEqual(["s, m"]);
			expect(log).toEqual([]);
		});

		it("that comes after it went leaves the app's value alone", async () => {
			const { app, props, act, click } = await draw({ value: "s", root: { defaultValue: "m" } });
			props.mounted = false;
			await act();
			await click("reset");
			expect(app.heldValue()).toBe("s");
		});

		it("is neither invalid, dirty nor touched any more", async () => {
			const { submit, choose, click, focus, linesOf } = await draw({
				field: { name: "size", validate: () => "Sold out" },
			});
			await choose("Large");
			await focus("note");
			await submit();
			expect(linesOf("field says")).toEqual(["focused touched dirty filled invalid"]);
			await click("reset");
			expect(linesOf("error")).toBeNull();
			expect(linesOf("value")).toEqual(["Pick a size"]);
			await focus("note");
			expect(linesOf("trigger says")![0]).not.toMatch(/dirty|filled|valid/);
		});
	});
});
