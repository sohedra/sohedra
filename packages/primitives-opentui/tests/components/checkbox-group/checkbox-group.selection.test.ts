import { describe, expect, it, vi } from "vitest";

import { drawGroup } from "../../kit/kit-checkbox-group.js";

describe("CheckboxGroup", () => {
	it("tells the values ticked, in the order they were, and binds them", async () => {
		const { app, choose, ticked } = await drawGroup();
		expect(app.heldValue()).toEqual([]);
		expect(await choose("corn", "ham", "corn label")).toEqual([
			"corn:none",
			"corn+ham:none",
			"ham:none",
		]);
		expect(ticked()).toEqual(["ham"]);
		expect(app.heldValue()).toEqual(["ham"]);
	});

	it("is ticked by the keyboard, one stop of Tab after another", async () => {
		const { focus, press, focused, ticked } = await drawGroup();
		await focus("ham");
		await press("Tab");
		await press("Space");
		await press("Tab");
		await press("Space");
		expect(focused()).toBe("corn");
		expect(ticked()).toEqual(["olives", "corn"]);
	});

	it("starts with defaultValue, and with the app's value over that", async () => {
		const group = { defaultValue: ["ham"] };
		expect((await drawGroup({ group })).ticked()).toEqual(["ham"]);
		expect((await drawGroup({ group, value: ["corn"] })).ticked()).toEqual(["corn"]);
	});

	it("follows the app, also to nothing, which it doesn't tell of that", async () => {
		const { props, act, log, ticked } = await drawGroup({ value: ["ham"] });
		props.value = ["olives", "corn"];
		await act();
		expect(ticked()).toEqual(["olives", "corn"]);
		props.value = undefined;
		await act();
		expect(ticked()).toEqual([]);
		expect(log).toEqual([]);
	});

	it("takes a checkbox's name for its value when it has none", async () => {
		const { choose } = await drawGroup({
			field: {},
			toppings: [{ label: "ham", name: "with-ham" }],
		});
		expect(await choose("ham")).toEqual(["with-ham:none"]);
	});

	it("stays as it is when the group or the checkbox cancels", async () => {
		const { props, act, choose, ticked } = await drawGroup({
			value: ["ham"],
			group: { onValueChange: (_next, details) => details.cancel() },
		});
		await choose("corn");
		expect(ticked()).toEqual(["ham"]);
		props.group = {};
		props.toppings = [{ label: "corn", onCheckedChange: (_next, details) => details.cancel() }];
		await act();
		expect(await choose("corn")).toEqual([]);
		expect(ticked()).toEqual([]);
	});

	it("keeps a read-only checkbox as it is, and the others not", async () => {
		const { choose } = await drawGroup({
			toppings: [{ label: "ham", readOnly: true }, { label: "corn" }],
		});
		expect(await choose("ham", "corn")).toEqual(["corn:none"]);
	});

	it("disabled disables each checkbox", async () => {
		const { choose, press, focus, focused, linesOf } = await drawGroup({
			all: {},
			group: { disabled: true },
			toppings: [{ label: "ham", disabled: false }],
		});
		expect(linesOf("ham mark")).toEqual(["o!"]);
		expect(await choose("all", "ham", "ham label")).toEqual([]);
		await focus("elsewhere");
		await press("Tab");
		expect(focused()).toBe("elsewhere");
	});

	describe("with a checkbox for all", () => {
		it("ticks all and none by it, and says which are ticked", async () => {
			const onCheckedChange = vi.fn();
			const { choose, all, ticked } = await drawGroup({
				all: {},
				toppings: [{ label: "ham", onCheckedChange }, { label: "corn" }],
			});
			expect(all()).toBe("none");
			expect(await choose("all")).toEqual(["ham+corn:none"]);
			expect(ticked()).toEqual(["ham", "corn"]);
			expect(all()).toBe("all");
			expect(await choose("all")).toEqual(["nothing:none"]);
			expect(all()).toBe("none");
			expect(onCheckedChange).not.toHaveBeenCalled();
			await choose("ham");
			expect(all()).toBe("some");
			await choose("corn");
			expect(all()).toBe("all");
		});

		it("goes from some to all, to none, and back to those the user had", async () => {
			const { choose, focus, press, ticked } = await drawGroup({ all: {}, value: ["olives"] });
			await choose("all");
			expect(ticked()).toEqual(["ham", "olives", "corn"]);
			await focus("all");
			await press("Space");
			expect(ticked()).toEqual([]);
			await press("Space");
			expect(ticked()).toEqual(["olives"]);
		});

		it("leaves the disabled ones as they are", async () => {
			const { choose, ticked, all } = await drawGroup({
				all: {},
				value: ["ham"],
				toppings: [
					{ label: "ham", disabled: true },
					{ label: "olives", disabled: true },
					{ label: "corn" },
				],
			});
			await choose("all");
			expect(ticked()).toEqual(["ham", "corn"]);
			expect(all()).toBe("some");
			await choose("all");
			expect(ticked()).toEqual(["ham"]);
		});

		it("stays as it is when its own handler or the group's cancels, and offers all again", async () => {
			const cancel = (_next: unknown, details: { cancel(): void }) => details.cancel();
			const { props, act, choose, ticked } = await drawGroup({
				all: { onCheckedChange: cancel },
				value: ["ham"],
			});
			expect(await choose("all")).toEqual([]);
			props.all = {};
			props.group = { onValueChange: cancel };
			await act();
			expect(await choose("all", "all")).toEqual(["ham+olives+corn:none", "ham+olives+corn:none"]);
			expect(ticked()).toEqual(["ham"]);
		});

		it("says that some are ticked while the app forces it", async () => {
			const { choose, all, ticked } = await drawGroup({ all: { indeterminate: true } });
			expect(all()).toBe("some");
			await choose("all");
			expect(all()).toBe("some");
			expect(ticked()).toEqual(["ham", "olives", "corn"]);
		});
	});
});
