import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import { drawScreen } from "../../kit/kit-screen.svelte.js";
import ComboboxInForm from "./fixtures/combobox-in-form.svelte";

type FormProps = ComponentProps<typeof ComboboxInForm>;

async function draw(props: FormProps = {}) {
	const screen = await drawScreen(ComboboxInForm, props, { width: 60, height: 20 });
	const { log, click } = screen;
	return {
		...screen,
		/** Presses the form's button: the values it submitted, or `null` when it was kept from it. */
		submit: async (): Promise<Record<string, unknown> | null> => {
			log.length = 0;
			await click("submit");
			const last = log.find((entry) => entry.startsWith("submit:"));
			return last ? (JSON.parse(last.slice("submit:".length)) as Record<string, unknown>) : null;
		},
		choose: async (name: string) => {
			await click("trigger");
			await click(`item ${name}`);
		},
	};
}

describe("Combobox in a Form", () => {
	describe("is submitted", () => {
		it("under the Field's name, or under its own in a Field without one", async () => {
			const root = { name: "own", defaultValue: "Medium" };
			const named = await draw({ root });
			expect(await named.submit()).toEqual({ size: "Medium", note: "" });
			const unnamed = await draw({ root, field: {} });
			expect(await unnamed.submit()).toEqual({ own: "Medium", note: "" });
		});

		it("as its value, never as the text typed", async () => {
			const { app, log, focus, type, act } = await draw({ value: "Medium" });
			await focus("input");
			await type("zz");
			await act(app.submit);
			expect(log.at(-1)).toBe('submit:{"size":"Medium","note":""}');
		});

		it("as a list with several", async () => {
			const { submit, choose } = await draw({ root: { multiple: true, defaultValue: ["Small"] } });
			await choose("Large");
			expect(await submit()).toMatchObject({ size: ["Small", "Large"] });
		});

		it.each([
			{ how: "the `value` of an object with a label", root: {}, sent: "s" },
			{
				how: "what itemToStringValue gives",
				root: { itemToStringValue: ({ value }: { value: string }) => `size-${value}` },
				sent: "size-s",
			},
		])("as $how", async ({ root, sent }) => {
			const items = [{ value: "s", label: "Small" }];
			const { submit, choose } = await draw({ items, root });
			await choose("Small");
			expect(await submit()).toMatchObject({ size: sent });
		});

		it("not while it is disabled", async () => {
			const { submit } = await draw({ root: { disabled: true, defaultValue: "Medium" } });
			expect(await submit()).not.toHaveProperty("size");
		});
	});

	describe("Enter in its input", () => {
		it("submits the form only while the list is closed, not as it chooses or closes", async () => {
			const { log, focus, type, press } = await draw();
			await focus("input");
			await type("sm");
			await press("Down");
			await press("Enter");
			expect(log).toEqual(['"Small":item-press']);
			await press("Enter");
			expect(log.at(-1)).toBe('submit:{"size":"Small","note":""}');
		});

		it("closes a list with nothing highlighted, and submits the form too", async () => {
			const { log, focus, type, press, linesOf } = await draw();
			await focus("input");
			await type("sm");
			await press("Enter");
			expect(linesOf("popup")).toBeNull();
			expect(log).toEqual(['submit:{"size":"","note":""}']);
		});

		it("in the popup never submits it", async () => {
			const { log, focus, press, type, linesOf } = await draw({ inside: true });
			await focus("trigger");
			await press("Enter");
			await type("zz");
			await press("Enter");
			expect(linesOf("popup")).toBeNull();
			expect(log).toEqual([]);
		});
	});

	describe("while it is required", () => {
		it.each([
			{ inside: false, control: "input" },
			{ inside: true, control: "trigger" },
		])(
			"keeps the form from being submitted without a value, and gives its $control focus",
			async ({ inside, control }) => {
				const { submit, choose, linesOf, focused } = await draw({
					inside,
					root: { required: true },
				});
				expect(await submit()).toBeNull();
				expect(linesOf("error")).not.toBeNull();
				expect(focused()).toBe(control);
				await choose("Small");
				expect(linesOf("error")).toBeNull();
				expect(await submit()).toMatchObject({ size: "Small" });
			},
		);

		it("needs one item of several, and none while it is read-only or disabled, or gone", async () => {
			const { props, act, submit } = await draw({
				root: { multiple: true, required: true, defaultValue: [] },
			});
			expect(await submit()).toBeNull();
			props.root = { multiple: true, required: true, readOnly: true };
			await act();
			expect(await submit()).not.toBeNull();
			props.root = { multiple: true, required: true, disabled: true };
			await act();
			expect(await submit()).not.toBeNull();
			props.root = { multiple: true, required: true };
			await act();
			expect(await submit()).toBeNull();
			props.mounted = false;
			await act();
			expect(await submit()).not.toBeNull();
		});
	});

	it("shows the Form's errors for it until an item is chosen", async () => {
		const { choose, linesOf } = await draw({ form: { errors: { size: "Sold out" } } });
		expect(linesOf("error")).toEqual(["Sold out"]);
		await choose("Medium");
		expect(linesOf("error")).toBeNull();
	});

	describe("on a reset", () => {
		it("goes back to its default value and the text of that, without telling the app", async () => {
			const { log, choose, click, textIn, linesOf } = await draw({
				root: { defaultValue: "Small" },
			});
			await choose("Large");
			log.length = 0;
			await click("reset");
			expect(textIn("input")).toBe("Small");
			expect(linesOf("value")).toEqual(["Small"]);
			expect(log).toEqual([]);
		});

		it("goes back to nothing, neither dirty nor invalid", async () => {
			const { choose, submit, click, textIn, linesOf } = await draw({
				field: { name: "size", validate: () => "Sold out" },
			});
			await choose("Large");
			await submit();
			expect(linesOf("field says")![0]).toContain("invalid");
			await click("reset");
			expect(textIn("input")).toBe("");
			expect(linesOf("error")).toBeNull();
			expect(linesOf("trigger says")![0]).not.toMatch(/invalid|dirty|filled/);
		});

		it("goes back to its default list", async () => {
			const { choose, click, linesOf } = await draw({
				root: { multiple: true, defaultValue: ["Small", "Medium"] },
			});
			await choose("Large");
			await click("reset");
			expect(linesOf("value")).toEqual(["Small, Medium"]);
		});
	});
});
