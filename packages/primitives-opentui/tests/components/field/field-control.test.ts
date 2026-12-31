import type { ComponentProps } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { drawScreen } from "../../kit/kit-screen.svelte.js";
import FieldApp from "./fixtures/field-app.svelte";
import FieldSwap from "./fixtures/field-swap.svelte";

type AppProps = ComponentProps<typeof FieldApp>;

async function draw(props: AppProps = {}) {
	const screen = await drawScreen(FieldApp, props);
	return {
		...screen,
		text: () => screen.textIn("address"),
		fieldSays: () => screen.linesOf("field says")![0]!.split(" "),
	};
}

describe("Field.Control", () => {
	describe("its value", () => {
		it("goes with each key to onValueChange, and then to the app", async () => {
			const { app, log, focus, type, press, text } = await draw();
			await focus("address");
			await type("ab");
			await press("Back");
			expect(log).toEqual(["a:none", "ab:none", "a:none"]);
			expect(app.heldValue()).toBe("a");
			expect(text()).toBe("a");
		});

		it("takes a pasted text as one change, longer than the terminal's own limit too", async () => {
			const long = "x".repeat(1500);
			const { app, log, keys, act, focus } = await draw();
			await focus("address");
			await act(() => keys.pasteBracketedText(long));
			expect(log).toHaveLength(1);
			expect(app.heldValue()).toBe(long);
		});

		it("stays, on the screen too, when onValueChange cancels a change", async () => {
			const { app, focus, type, text, fieldSays } = await draw({
				value: "a",
				field: { validationMode: "onChange", validate: () => "No" },
				control: { onValueChange: (next, details) => next.includes("b") && details.cancel() },
			});
			await focus("address");
			await type("b");
			expect(text()).toBe("a");
			expect(app.heldValue()).toBe("a");
			expect(fieldSays()).toEqual(["focused", "filled"]);
			await type("c");
			expect(app.heldValue()).toBe("ac");
		});

		it("changes as the app does it, without onValueChange", async () => {
			const { props, act, log, text, fieldSays } = await draw({ value: "one" });
			props.value = "two";
			await act();
			expect(text()).toBe("two");
			expect(fieldSays()).toEqual(["dirty", "filled"]);
			expect(log).toEqual([]);
		});

		it("stays with the app on a reset that comes after it went", async () => {
			const { app, props, act } = await draw({
				inForm: true,
				value: "one",
				control: { defaultValue: "a" },
			});
			props.mounted = false;
			await act();
			await act(app.reset);
			expect(app.heldValue()).toBe("one");
		});

		it.each([null, undefined, ""])("is emptied by an app that sets it to %j", async (empty) => {
			const { props, act, text, fieldSays } = await draw({ value: "one" });
			props.value = empty;
			await act();
			expect(text()).toBe("");
			expect(fieldSays()).toEqual(["dirty"]);
		});

		it("is a number until the user types, and clean again once the app puts it back", async () => {
			const { app, props, act, focus, type, press, text, fieldSays } = await draw({ value: 12 });
			expect(text()).toBe("12");
			await focus("address");
			await type("3");
			expect(app.heldValue()).toBe("123");
			await press("Back");
			expect(app.heldValue()).toBe("12");
			props.value = 12;
			await act();
			expect(fieldSays()).toEqual(["focused", "filled"]);
		});
	});

	describe("its default value", () => {
		it("is what it starts with, and what a binding without a value gets with the first key", async () => {
			const { app, focus, type, text, fieldSays } = await draw({ control: { defaultValue: "a" } });
			expect(text()).toBe("a");
			expect(fieldSays()).toEqual(["filled"]);
			await focus("address");
			await type("b");
			expect(app.heldValue()).toBe("ab");
		});

		it("gives way to the app's own value", async () => {
			const { text } = await draw({ value: "mine", control: { defaultValue: "a" } });
			expect(text()).toBe("mine");
		});

		it("can change while the user hasn't, and not after", async () => {
			const { props, act, focus, type, text, fieldSays } = await draw({
				control: { defaultValue: "a" },
			});
			props.control = { defaultValue: "b" };
			await act();
			expect(text()).toBe("b");
			await focus("address");
			await type("!");
			props.control = { defaultValue: "c" };
			await act();
			expect(text()).toBe("b!");
			expect(fieldSays()).toContain("filled");
		});
	});

	describe("while it is disabled", () => {
		it.each([
			{ by: "its own prop", props: { control: { disabled: true } } },
			{ by: "its field", props: { field: { disabled: true } } },
			{ by: "a fieldset", props: { inForm: true, fieldset: { disabled: true } } },
		])("by $by takes no focus, key or press, and says so", async ({ props }) => {
			const { app, click, focus, focused, type, linesOf } = await draw({ value: "a", ...props });
			await click("address");
			await focus("address");
			expect(focused()).toBeNull();
			await type("b");
			expect(app.heldValue()).toBe("a");
			expect(linesOf("control says")).toEqual(["disabled filled"]);
		});

		it("lets go of the focus it had, and takes keys again once it is enabled and focused", async () => {
			const { props, act, focus, focused, type, fieldSays, text } = await draw({ value: "a" });
			await focus("address");
			props.control = { disabled: true };
			await act();
			expect(focused()).toBeNull();
			expect(fieldSays()).toEqual(["filled"]);
			await type("b");
			props.control = { disabled: false };
			await act();
			expect(fieldSays()).toEqual(["filled"]);
			await focus("address");
			await type("c");
			expect(fieldSays()).toEqual(["focused", "dirty", "filled"]);
			expect(text()).toBe("ac");
		});
	});

	it("is focused while it has focus, and touched once it lost it", async () => {
		const { click, press, focused, fieldSays } = await draw();
		await click("address");
		expect(focused()).toBe("address");
		expect(fieldSays()).toEqual(["focused"]);
		await press("Tab");
		expect(focused()).toBe("elsewhere");
		expect(fieldSays()).toEqual(["touched"]);
	});

	it("is focused from the start when it is made so", async () => {
		const { focused, fieldSays } = await draw({ control: { focused: true } });
		expect(focused()).toBe("address");
		expect(fieldSays()).toEqual(["focused"]);
	});

	describe("Enter", () => {
		it("validates it outside a form, and touches its field", async () => {
			const validate = vi.fn(() => "Unknown");
			const { focus, press, linesOf, fieldSays } = await draw({ value: "a", field: { validate } });
			await focus("address");
			await press("Enter");
			expect(validate).toHaveBeenCalledExactlyOnceWith("a", {});
			expect(linesOf("error")).toEqual(["Unknown"]);
			expect(fieldSays()).toEqual(["focused", "touched", "filled", "invalid"]);
		});

		it("submits its form once, and validates it once", async () => {
			const validate = vi.fn(() => null);
			const { log, focus, press } = await draw({
				inForm: true,
				value: "a",
				field: { name: "address", validate },
			});
			await focus("address");
			await press("Enter");
			expect(log).toEqual(['submit:{"address":"a"}']);
			expect(validate).toHaveBeenCalledTimes(1);
		});

		it("does nothing once the app's own key handler prevents it", async () => {
			const { log, focus, press, type, text } = await draw({
				inForm: true,
				control: {
					onKeyDown: (key) => {
						if (key.name === "return" || key.name === "x") {
							key.preventDefault();
						}
					},
				},
			});
			await focus("address");
			await press("Enter");
			await type("xy");
			expect(log).toEqual(["y:none"]);
			expect(text()).toBe("y");
		});
	});

	it("runs the app's own handlers beside its own", async () => {
		const heard: string[] = [];
		const { focus, type, press, fieldSays } = await draw({
			control: {
				onInput: (text) => void heard.push(`input ${text}`),
				onSubmit: (text) => void heard.push(`submit ${text}`),
				onFocus: () => void heard.push("focus"),
				onBlur: () => void heard.push("blur"),
			},
		});
		await focus("address");
		await type("a");
		await press("Enter");
		await press("Tab");
		expect(heard).toEqual(["focus", "input a", "submit a", "blur"]);
		expect(fieldSays()).toContain("touched");
	});

	it("works without a Field", async () => {
		const { focus, type, textIn, log } = await drawScreen(FieldSwap, { bare: true });
		await focus("name");
		await type("ab");
		expect(textIn("name")).toBe("ab");
		expect(log).toEqual(["a", "ab"]);
	});
});
