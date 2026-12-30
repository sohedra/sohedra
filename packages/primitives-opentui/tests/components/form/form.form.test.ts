import type { ComponentProps } from "svelte";
import { describe, expect, it, vi } from "vitest";

import type { FormSubmitEventDetails } from "../../../src/index.js";
import { drawForm } from "../../kit/kit-form.js";
import type FormApp from "./fixtures/form-app.svelte";

const NAME = { id: "name", field: { name: "name" }, control: { defaultValue: "Ada" } };
const needsAt = (value: unknown) => (String(value).includes("@") ? null : "No address");
const EMAIL = { id: "email", field: { name: "email", validate: needsAt } };

const withErrors = (errors: Record<string, string>): Partial<ComponentProps<typeof FormApp>> => ({
	form: { errors },
});

describe("Form", () => {
	describe("is submitted", () => {
		it("by its submit button, by a click and by a key", async () => {
			const { log, click, focus, press } = await drawForm([NAME]);
			await click("submit");
			await focus("submit");
			await press("Enter");
			await press("Space");
			expect(log).toEqual(Array.from({ length: 3 }, () => '{"name":"Ada"}'));
		});

		it("by Enter in a text field, by keys alone", async () => {
			const { log, press, type } = await drawForm([NAME, EMAIL], { terms: true });
			await press("Tab");
			await type("!");
			await press("Tab");
			await type("a@b.c");
			await press("Tab");
			await press("Space");
			await press("Tab");
			await press("Tab", { shift: true });
			await press("Tab", { shift: true });
			await press("Enter");
			expect(log).toEqual(['{"name":"Ada!","email":"a@b.c","terms":true}']);
		});

		it("by Enter as its first submit button is, whichever came first", async () => {
			const { props, act, log, focus, press, click } = await drawForm([NAME], {
				buttons: [{ disabled: true }, {}],
			});
			const sent = async () => {
				log.length = 0;
				await focus("name");
				await press("Enter");
				return log.length;
			};
			expect(await sent()).toBe(0);
			await click("submit 1");
			expect(log).toHaveLength(1);
			props.buttons = [{}, { disabled: true }];
			await act();
			expect(await sent()).toBe(1);
			props.first = { disabled: true };
			await act();
			expect(await sent()).toBe(0);
			props.first = null;
			await act();
			expect(await sent()).toBe(1);
			props.buttons = [{ type: "button", disabled: true }, {}];
			await act();
			expect(await sent()).toBe(1);
		});

		it("by the app, and says why: nothing of the user's", async () => {
			const onFormSubmit = vi.fn((_values: object, _details: FormSubmitEventDetails) => {});
			const { submit } = await drawForm([NAME], { form: { onFormSubmit } });
			expect(await submit()).toEqual({ name: "Ada" });
			expect(onFormSubmit.mock.calls[0]![1]).toMatchObject({ reason: "none", event: undefined });
		});
	});

	describe("its values", () => {
		it("leave out a field that is unnamed, disabled or gone", async () => {
			const { props, act, submit } = await drawForm([
				NAME,
				{ id: "unnamed", control: { defaultValue: "x" } },
				{ id: "off", field: { name: "off", disabled: true }, control: { defaultValue: "x" } },
				{ id: "gone", field: { name: "gone" }, control: { defaultValue: "x" } },
			]);
			expect(await submit()).toEqual({ name: "Ada", gone: "x" });
			props.entries = [NAME];
			await act();
			expect(await submit()).toEqual({ name: "Ada" });
		});

		it("are under the field's name, else its control's, as they are now", async () => {
			const { props, act, submit } = await drawForm([
				{ id: "a", field: { name: "field" }, control: { name: "own" } },
			]);
			expect(await submit()).toEqual({ field: "" });
			props.entries = [{ id: "a", field: {}, control: { name: "own" } }];
			await act();
			expect(await submit()).toEqual({ own: "" });
		});

		it("are given to a validator too", async () => {
			const validate = vi.fn((_value: unknown, _values: object) => null);
			const { submit } = await drawForm([NAME, { id: "b", field: { name: "b", validate } }]);
			await submit();
			expect(validate).toHaveBeenCalledExactlyOnceWith("", { name: "Ada", b: "" });
		});
	});

	describe("isn't submitted", () => {
		it("while a field is invalid, and each says why", async () => {
			const { submit, errorOf, says } = await drawForm([NAME, EMAIL], { terms: true });
			expect(await submit()).toBeNull();
			expect(errorOf("name")).toBeNull();
			expect(says("name")).toEqual(["filled", "valid"]);
			expect(errorOf("email")).toBe("No address");
			expect(errorOf("terms")).toBe("Accept the terms");
		});

		it("while a field without a name is", async () => {
			const { submit, write } = await drawForm([NAME, { id: "x", control: { required: true } }]);
			expect(await submit()).toBeNull();
			await write("x", "1");
			expect(await submit()).toEqual({ name: "Ada" });
		});

		it("while the app says that a field is invalid", async () => {
			const { props, act, submit } = await drawForm([
				{ ...NAME, field: { name: "name", invalid: true, validate: () => null } },
			]);
			expect(await submit()).toBeNull();
			props.entries = [NAME];
			await act();
			expect(await submit()).toEqual({ name: "Ada" });
		});

		it("but is with an invalid field that is disabled or gone", async () => {
			const { props, act, submit } = await drawForm([NAME, EMAIL]);
			expect(await submit()).toBeNull();
			props.entries = [NAME, { ...EMAIL, field: { ...EMAIL.field, disabled: true } }];
			await act();
			expect(await submit()).toEqual({ name: "Ada" });
			props.entries = [NAME, EMAIL];
			await act();
			expect(await submit()).toBeNull();
			props.entries = [NAME];
			await act();
			expect(await submit()).toEqual({ name: "Ada" });
		});
	});

	describe("a validator that answers later", () => {
		it("doesn't hold a submit back", async () => {
			const validate = () => new Promise<string>(() => {});
			const { submit, says } = await drawForm([{ ...NAME, field: { name: "name", validate } }]);
			expect(await submit()).toEqual({ name: "Ada" });
			expect(says("name")).toEqual(["filled"]);
		});

		it.each([
			{ mode: "onSubmit", next: { name: "Ada" } },
			{ mode: "onBlur", next: null },
			{ mode: "onChange", next: null },
		] as const)(
			"that refused the value: the next submit of it gives $next with $mode",
			async ({ mode, next }) => {
				const validate = () => Promise.resolve("Taken");
				const { submit, errorOf } = await drawForm(
					[{ ...NAME, field: { name: "name", validate } }],
					{ form: { validationMode: mode } },
				);
				await submit();
				expect(errorOf("name")).toBe("Taken");
				expect(await submit()).toEqual(next);
			},
		);
	});

	describe("validationMode", () => {
		it("is that of each field without one of its own", async () => {
			const { write, focus, errorOf } = await drawForm(
				[
					{ id: "a", field: { name: "a", validate: needsAt } },
					{ id: "b", field: { name: "b", validate: needsAt, validationMode: "onBlur" } },
				],
				{ form: { validationMode: "onChange" } },
			);
			await write("a", "x");
			expect(errorOf("a")).toBe("No address");
			await write("b", "x");
			expect(errorOf("b")).toBeNull();
			await focus("elsewhere");
			expect(errorOf("b")).toBe("No address");
		});
	});

	describe("validate()", () => {
		it("validates every field, or the one it names, and submits nothing", async () => {
			const { app, act, log, focused, errorOf } = await drawForm([
				EMAIL,
				{ id: "other", field: { name: "other", validate: needsAt } },
			]);
			await act(() => app.validate("other"));
			expect(errorOf("email")).toBeNull();
			expect(errorOf("other")).toBe("No address");
			await act(() => app.validate());
			expect(errorOf("email")).toBe("No address");
			expect(focused()).toBeNull();
			expect(log).toEqual([]);
		});
	});

	describe("errors", () => {
		const both = withErrors({ name: "Taken", email: "Unknown" });

		it("show at the fields they name, until the value there changes", async () => {
			const { write, errorOf, says } = await drawForm(
				[NAME, { id: "email", field: { name: "email" } }],
				both,
			);
			expect(errorOf("name")).toBe("Taken");
			expect(says("name")).toContain("invalid");
			await write("name", "!");
			expect(errorOf("name")).toBeNull();
			expect(errorOf("email")).toBe("Unknown");
		});

		it("come back with another object of the app's, not with the same", async () => {
			const { props, act, write, errorOf } = await drawForm([NAME], both);
			await write("name", "!");
			props.form = { ...props.form, validationMode: "onSubmit" };
			await act();
			expect(errorOf("name")).toBeNull();
			props.form = { errors: { name: "Still taken" } };
			await act();
			expect(errorOf("name")).toBe("Still taken");
		});

		it("keep the same values from being submitted again, and not a fix in another field", async () => {
			const { submit, write, errorOf } = await drawForm(
				[NAME, { id: "team", field: { name: "team" } }],
				withErrors({ name: "Taken in this team" }),
			);
			expect(await submit()).toBeNull();
			await write("team", "b");
			expect(errorOf("name")).toBe("Taken in this team");
			expect(await submit()).toEqual({ name: "Ada", team: "b" });
		});

		it("stay while another field holds the form back", async () => {
			const { submit, write, errorOf } = await drawForm(
				[NAME, EMAIL],
				withErrors({ name: "Taken" }),
			);
			await write("email", "x");
			expect(await submit()).toBeNull();
			expect(errorOf("name")).toBe("Taken");
			expect(errorOf("email")).toBe("No address");
		});
	});

	describe("on a reset", () => {
		it("puts each field back as it was, without onValueChange", async () => {
			const onValueChange = vi.fn();
			const { props, act, click, submit, write, textIn, errorOf, says } = await drawForm([
				{ ...NAME, control: { defaultValue: "Ada", onValueChange } },
				EMAIL,
			]);
			await write("name", "!");
			await write("email", "x");
			await submit();
			props.form = { errors: { name: "Taken" } };
			await act();
			onValueChange.mockClear();
			await click("reset");
			expect(textIn("name")).toBe("Ada");
			expect(textIn("email")).toBe("");
			expect(errorOf("name")).toBeNull();
			expect(errorOf("email")).toBeNull();
			expect(says("name")).toEqual(["touched", "filled"]);
			expect(onValueChange).not.toHaveBeenCalled();
		});

		it("drops what a validator still has to say of the old value", async () => {
			let answer = (_message: string) => {};
			const validate = () => new Promise<string>((resolve) => (answer = resolve));
			const { app, act, errorOf } = await drawForm([{ id: "a", field: { name: "a", validate } }]);
			await act(() => app.validate());
			await act(app.reset);
			await act(() => answer("Taken"));
			expect(errorOf("a")).toBeNull();
		});
	});
});
