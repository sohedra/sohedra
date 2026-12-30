import { describe, expect, it, vi } from "vitest";

import { drawRadios } from "../../kit/kit-radio-group.js";

describe("RadioGroup", () => {
	describe("in its Field", () => {
		it("is focused as long as focus is in it, and touched once that left or a radio was chosen", async () => {
			const { goTo, press, fieldSays } = await drawRadios({ inside: true });
			await goTo("small");
			await goTo("medium");
			await goTo("inside");
			expect(fieldSays()).toBe("focused");
			await goTo("after");
			expect(fieldSays()).toBe("touched");
			await goTo("small");
			await press("Down");
			expect(fieldSays()).toBe("focused touched dirty filled");
		});

		it("is focused from the start when one of its radios is made so", async () => {
			const { focused, fieldSays, chosen } = await drawRadios({
				sizes: [{ label: "small" }, { label: "large", focused: true }],
			});
			expect(focused()).toBe("large");
			expect(fieldSays()).toBe("focused");
			expect(chosen()).toEqual([]);
		});

		it("isn't touched as focus goes past it, and not chosen from by its own label", async () => {
			const { log, goTo, click, focused, fieldSays } = await drawRadios({ labelled: false });
			await goTo("before");
			await goTo("after");
			expect(fieldSays()).toBe("-");
			await click("label");
			expect(focused()).toBe("after");
			expect(log).toEqual([]);
		});

		it("isn't focused any more once it is disabled, or its focused radio goes, and not touched", async () => {
			const validate = vi.fn(() => "Sold out");
			const { props, act, goTo, press, focused, fieldSays } = await drawRadios({
				field: { validationMode: "onBlur", validate },
				inside: true,
			});
			await goTo("small");
			props.group = { disabled: true };
			await goTo("before");
			expect(fieldSays()).toBe("-");
			props.group = {};
			await goTo("small");
			await goTo("inside");
			props.group = { disabled: true };
			await goTo("before");
			expect(fieldSays()).toBe("-");
			props.group = {};
			await goTo("before");
			await press("Tab");
			expect(focused()).toBe("small");
			props.sizes = [{ label: "medium" }];
			await act();
			await goTo("before");
			expect(fieldSays()).toBe("-");
			await press("Tab");
			expect(focused()).toBe("medium");
			expect(validate).not.toHaveBeenCalled();
		});

		it("is dirty while another radio is chosen than at first", async () => {
			const { click, fieldSays } = await drawRadios({ group: { defaultValue: "small" } });
			await click("large");
			expect(fieldSays()).toContain("dirty");
			await click("small");
			expect(fieldSays()).not.toContain("dirty");
		});

		it("is validated with its value on each choice with onChange, the app's too", async () => {
			const validate = vi.fn((value: unknown) => (value === "large" ? "Sold out" : null));
			const { props, act, focus, press, linesOf } = await drawRadios({
				field: { validationMode: "onChange", validate },
			});
			await focus("medium");
			await press("Down");
			expect(validate).toHaveBeenCalledExactlyOnceWith("large", {});
			expect(linesOf("error")).toEqual(["Sold out"]);
			props.value = "small";
			await act();
			expect(validate).toHaveBeenCalledTimes(2);
			expect(linesOf("error")).toBeNull();
		});

		it("is validated with onBlur once focus leaves it, not between its radios", async () => {
			const validate = vi.fn(() => "Sold out");
			const { goTo, press, linesOf } = await drawRadios({
				field: { validationMode: "onBlur", validate },
			});
			await goTo("small");
			await press("Down");
			await goTo("medium");
			expect(validate).not.toHaveBeenCalled();
			await goTo("after");
			expect(validate).toHaveBeenCalledExactlyOnceWith("medium", {});
			expect(linesOf("error")).toEqual(["Sold out"]);
		});
	});

	describe("in a Form", () => {
		it("is submitted as the value chosen, or null, under its field's name or its own", async () => {
			const { props, act, submit, click } = await drawRadios();
			expect(await submit()).toBeNull();
			await click("large");
			expect(await submit()).toBe("large");
			props.field = {};
			props.group = { name: "size" };
			await act();
			expect(await submit()).toBe("large");
		});

		it("is submitted as null while the chosen radio is disabled, and not at all when it is", async () => {
			const { props, act, submit } = await drawRadios({
				value: "small",
				sizes: [{ label: "small", disabled: true }, { label: "large" }],
			});
			expect(await submit()).toBeNull();
			props.group = { disabled: true };
			await act();
			expect(await submit()).toBeUndefined();
		});

		it.each([
			{ name: "nothing is chosen", props: {}, first: "small" },
			{ name: "its value is no radio's", props: { value: "huge" }, first: "small" },
			{
				name: "the first radio is disabled",
				props: { sizes: [{ label: "small", disabled: true }, { label: "large" }] },
				first: "large",
			},
		])("holds the form back while it is required and $name", async ({ props, first }) => {
			const { submit, focused, press, linesOf, chosen } = await drawRadios({
				group: { required: true },
				...props,
			});
			expect(linesOf("large says")).toEqual(["required"]);
			expect(await submit()).toBe("held back");
			expect(linesOf("missing")).toEqual(["Choose one"]);
			expect(focused()).toBe(first);
			expect(chosen()).toEqual([]);
			await press("Space");
			expect(linesOf("missing")).toBeNull();
			expect(await submit()).toBe(first);
		});

		it("loses the form's error for it with a choice", async () => {
			const { click, fieldSays } = await drawRadios({ form: { errors: { size: "Sold out" } } });
			expect(fieldSays()).toBe("invalid");
			await click("large");
			expect(fieldSays()).not.toContain("invalid");
		});

		it("goes back to its default on a reset, without telling the app", async () => {
			const { app, act, log, click, chosen, fieldSays } = await drawRadios({
				group: { defaultValue: "small" },
			});
			await click("large");
			log.length = 0;
			await act(app.reset);
			expect(chosen()).toEqual(["small"]);
			expect(app.heldValue()).toBe("small");
			expect(fieldSays()).toBe("focused touched filled");
			expect(log).toEqual([]);
		});
	});
});
