import type { ComponentProps } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { drawScreen } from "../../kit/kit-screen.svelte.js";
import FieldApp from "./fixtures/field-app.svelte";
import FieldSwap from "./fixtures/field-swap.svelte";

const PARTS = ["field says", "label says", "control says", "description says"];

async function draw(props: ComponentProps<typeof FieldApp> = {}) {
	const screen = await drawScreen(FieldApp, props);
	return {
		...screen,
		/** What the root, the label, the control and the description say of the field. */
		say: () => PARTS.map((part) => screen.linesOf(part)?.join(" ")),
	};
}

async function drawSwap(props: ComponentProps<typeof FieldSwap> = {}) {
	const screen = await drawScreen(FieldSwap, props);
	return { ...screen, fieldSays: () => screen.linesOf("field says")![0]!.split(" ") };
}

const onAll = (words: string) => PARTS.map(() => words);

describe("Field.Root", () => {
	it("gives each part the field's state as the user goes on", async () => {
		const { focus, type, press, say } = await draw();
		expect(say()).toEqual(onAll("-"));
		await focus("address");
		expect(say()).toEqual(onAll("focused"));
		await type("a");
		expect(say()).toEqual(onAll("focused dirty filled"));
		await press("Back");
		expect(say()).toEqual(onAll("focused"));
		await focus("elsewhere");
		expect(say()).toEqual(onAll("touched"));
	});

	it("says on each part that it is disabled, and isn't invalid by its own rules then", async () => {
		const { app, act, props, say, linesOf } = await draw({
			value: "a",
			field: { validate: () => "No" },
		});
		await act(app.validate);
		expect(say()).toEqual(onAll("filled invalid"));
		props.field = { validate: () => "No", disabled: true };
		await act();
		expect(say()).toEqual(onAll("disabled filled"));
		expect(linesOf("error")).toBeNull();
		props.field = { validate: () => "No", disabled: true, invalid: true };
		await act();
		expect(say()).toEqual(onAll("disabled filled invalid"));
	});

	describe("the state the app gives it", () => {
		it("is on each part, whatever the user does", async () => {
			const { focus, type, say } = await draw({ field: { dirty: false, touched: false } });
			await focus("address");
			await type("a");
			await focus("elsewhere");
			expect(say()).toEqual(onAll("filled"));
		});

		it("is dirty, touched and invalid from the start", async () => {
			const { say } = await draw({ field: { dirty: true, touched: true, invalid: true } });
			expect(say()).toEqual(onAll("touched dirty invalid"));
		});

		it("that says dirty lets a required value be missed before the user typed", async () => {
			const { props, act, focus, say } = await draw({
				field: { dirty: true, validationMode: "onBlur" },
				control: { required: true },
			});
			props.field = { validationMode: "onBlur" };
			await act();
			await focus("address");
			await focus("elsewhere");
			expect(say()[0]).toBe("touched invalid");
		});
	});

	describe("validate()", () => {
		it("validates the value it holds now", async () => {
			const validate = vi.fn((value: unknown) => (value === "ab" ? null : "No"));
			const { app, act, focus, type, linesOf } = await draw({ field: { validate } });
			await act(app.validate);
			expect(linesOf("error")).toEqual(["No"]);
			await focus("address");
			await type("ab");
			await act(app.validate);
			expect(validate).toHaveBeenLastCalledWith("ab", {});
			expect(linesOf("error")).toBeNull();
		});

		it("says that a required value is missing, though the user never typed", async () => {
			const { app, act, say } = await draw({ control: { required: true } });
			await act(app.validate);
			expect(say()[0]).toBe("invalid");
		});

		it("runs the validator without a control too", async () => {
			const { app, act, linesOf } = await drawSwap({
				control: "none",
				field: { validate: () => "Add one" },
			});
			await act(app.validate);
			expect(linesOf("error")).toEqual(["Add one"]);
		});
	});

	describe("when its control is exchanged", () => {
		it("goes on with the value of the new one", async () => {
			const { props, act, focus, fieldSays } = await drawSwap({ initial: "a" });
			expect(fieldSays()).toEqual(["filled"]);
			props.initial = "";
			props.control = "other";
			await act();
			expect(fieldSays()).toEqual(["-"]);
			await focus("other");
			expect(fieldSays()).toEqual(["focused"]);
		});

		it("compares what is typed with the first value it had", async () => {
			const { props, act, focus, type, press, fieldSays } = await drawSwap({ initial: "a" });
			props.initial = "ab";
			props.control = "other";
			await act();
			await focus("other");
			await press("Back");
			expect(fieldSays()).not.toContain("dirty");
			await type("b");
			expect(fieldSays()).toContain("dirty");
		});

		it("has its label press the new one", async () => {
			const { props, act, click, focused, fieldSays } = await drawSwap();
			props.control = "agree";
			await act();
			await click("label");
			expect(fieldSays()).toEqual(["focused", "dirty", "filled"]);
			props.control = "other";
			await act();
			await click("label");
			expect(focused()).toBe("other");
		});

		it("isn't focused any more once the focused one is gone", async () => {
			const { props, act, focus, fieldSays } = await drawSwap();
			await focus("name");
			props.control = "none";
			await act();
			expect(fieldSays()).toEqual(["-"]);
		});
	});
});
