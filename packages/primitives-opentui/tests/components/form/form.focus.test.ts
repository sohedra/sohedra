import { describe, expect, it } from "vitest";

import { drawForm } from "../../kit/kit-form.js";

const required = (id: string) => ({ id, field: { name: id }, control: { required: true } });
const plain = (id: string) => ({ id, field: { name: id }, control: { defaultValue: id } });

describe("Form focus", () => {
	describe("on a submit that is held back", () => {
		it("goes to the first invalid field on the screen, wherever it was added", async () => {
			const { props, act, submit, focused } = await drawForm([plain("a"), required("b")]);
			props.entries = [required("c"), plain("a"), required("b")];
			await act();
			await submit();
			expect(focused()).toBe("c");
			props.entries = [plain("a"), required("b"), required("c")];
			await act();
			await submit();
			expect(focused()).toBe("b");
		});

		it("passes an invalid field that is disabled", async () => {
			const { submit, focused } = await drawForm([
				{ ...required("a"), field: { name: "a", disabled: true, invalid: true } },
				required("b"),
			]);
			await submit();
			expect(focused()).toBe("b");
		});

		it("selects the text there, which the next key replaces", async () => {
			const { submit, focused, type, textIn } = await drawForm([
				{ ...plain("a"), field: { name: "a", validate: (value) => (value === "x" ? null : "No") } },
			]);
			await submit();
			expect(focused()).toBe("a");
			await type("x");
			expect(textIn("a")).toBe("x");
			expect(await submit()).toEqual({ a: "x" });
		});
	});

	describe("with errors the app gives after a submit", () => {
		it("goes to the first field they name, once", async () => {
			const { props, act, submit, focus, focused } = await drawForm([
				plain("a"),
				plain("b"),
				plain("c"),
			]);
			await submit();
			props.form = { errors: {} };
			await act();
			expect(focused()).toBeNull();
			props.form = { errors: { c: "No", b: "No" } };
			await act();
			expect(focused()).toBe("b");
			await focus("elsewhere");
			props.form = { errors: { a: "No" } };
			await act();
			expect(focused()).toBe("elsewhere");
		});

		it("stays with a user who typed on meanwhile", async () => {
			const { props, act, submit, write, focused } = await drawForm([plain("a"), plain("b")]);
			await submit();
			await write("b", "!");
			props.form = { errors: { a: "No" } };
			await act();
			expect(focused()).toBe("b");
		});

		it("doesn't move without a submit", async () => {
			const { props, act, focused } = await drawForm([plain("a")]);
			props.form = { errors: { a: "No" } };
			await act();
			expect(focused()).toBeNull();
		});
	});
});
