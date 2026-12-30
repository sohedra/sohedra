import { describe, expect, it, vi } from "vitest";

import { drawGroup } from "../../kit/kit-checkbox-group.js";

const needsOne = (value: unknown) => ((value as string[]).length > 0 ? null : "Choose one");

describe("CheckboxGroup", () => {
	describe("in its Field", () => {
		it("is filled while any is ticked, and dirty while others are than at first", async () => {
			const { choose, focus, fieldSays } = await drawGroup({ group: { defaultValue: ["ham"] } });
			expect(fieldSays()).toBe("filled");
			await choose("ham");
			expect(fieldSays()).toBe("focused dirty");
			await choose("corn");
			expect(fieldSays()).toBe("focused touched dirty filled");
			await choose("corn", "ham");
			await focus("elsewhere");
			expect(fieldSays()).toBe("touched filled");
		});

		it("stays focused when a checkbox without the focus goes", async () => {
			const { props, act, focus, fieldSays } = await drawGroup();
			await focus("corn");
			props.toppings = [{ label: "corn" }];
			await act();
			expect(fieldSays()).toBe("focused");
		});

		it("does nothing for a press on the group's own label", async () => {
			for (const labelled of [true, false]) {
				const { choose, focused } = await drawGroup({ labelled });
				expect(await choose("label")).toEqual([]);
				expect(focused()).toBeNull();
			}
		});

		it("is validated with all its values, on each change with onChange", async () => {
			const validate = vi.fn(needsOne);
			const { props, act, choose, linesOf } = await drawGroup({
				all: {},
				field: { validationMode: "onChange", validate },
			});
			await choose("all", "all");
			expect(validate.mock.calls.map(([value]) => value)).toEqual([["ham", "olives", "corn"], []]);
			expect(linesOf("error")).toEqual(["Choose one"]);
			props.value = ["corn"];
			await act();
			expect(validate).toHaveBeenCalledTimes(3);
			expect(linesOf("error")).toBeNull();
		});

		it("is validated as a checkbox is left with onBlur", async () => {
			const validate = vi.fn(needsOne);
			const { focus, linesOf } = await drawGroup({ field: { validationMode: "onBlur", validate } });
			await focus("ham");
			expect(validate).not.toHaveBeenCalled();
			await focus("elsewhere");
			expect(validate).toHaveBeenCalledExactlyOnceWith([], {});
			expect(linesOf("error")).toEqual(["Choose one"]);
		});

		it("sees a value that the app adds to its list in place", async () => {
			const value = $state(["ham"]);
			const { app, act, ticked, fieldSays } = await drawGroup({ value });
			await act(() => app.push("corn"));
			expect(ticked()).toEqual(["ham", "corn"]);
			expect(fieldSays()).toBe("dirty filled");
		});
	});

	describe("in a Form", () => {
		it("is submitted as the values ticked, but of a checkbox that is disabled or gone", async () => {
			const toppings = [{ label: "ham", disabled: true }, { label: "olives" }, { label: "corn" }];
			const { props, act, submit } = await drawGroup({
				all: {},
				value: ["ham", "olives", "corn"],
				toppings,
			});
			expect(await submit()).toEqual(["olives", "corn"]);
			props.toppings = toppings.slice(0, 2);
			await act();
			expect(await submit()).toEqual(["olives"]);
		});

		it("holds the form back until each required checkbox is ticked, and focuses the one", async () => {
			const { submit, focused, choose, press, linesOf } = await drawGroup({
				all: {},
				toppings: [{ label: "ham" }, { label: "corn", required: true }],
			});
			expect(await submit()).toBeNull();
			expect(focused()).toBe("corn");
			await choose("ham");
			expect(linesOf("missing")).toEqual(["Needed"]);
			await choose("corn");
			expect(linesOf("missing")).toBeNull();
			await press("Enter");
			expect(await submit()).toEqual(["ham", "corn"]);
		});

		it("focuses the first checkbox it can for an error of the group, not the one for all", async () => {
			const { submit, focused, linesOf } = await drawGroup({
				all: {},
				field: { name: "toppings", validate: needsOne },
				toppings: [{ label: "ham", disabled: true }, { label: "corn" }],
			});
			expect(await submit()).toBeNull();
			expect(focused()).toBe("corn");
			expect(linesOf("error")).toEqual(["Choose one"]);
		});

		it("is validated without a checkbox too", async () => {
			const { submit, linesOf } = await drawGroup({
				mounted: false,
				field: { name: "toppings", validate: needsOne },
			});
			expect(await submit()).toBeNull();
			expect(linesOf("error")).toEqual(["Choose one"]);
		});

		it("goes back to its default on a reset, without telling the app", async () => {
			const { app, act, log, choose, submit, ticked, fieldSays } = await drawGroup({
				all: {},
				group: { defaultValue: ["ham"] },
			});
			await choose("all");
			await submit();
			log.length = 0;
			await act(app.reset);
			expect(ticked()).toEqual(["ham"]);
			expect(app.heldValue()).toEqual(["ham"]);
			expect(fieldSays()).toBe("focused filled");
			expect(log).toEqual([]);
		});
	});
});
