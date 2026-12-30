import { describe, expect, it } from "vitest";

import { drawRadios } from "../../kit/kit-radio-group.js";

describe("RadioGroup by the keyboard", () => {
	it.each([
		{ direction: "ltr", next: "Right", previous: "Left" },
		{ direction: "rtl", next: "Left", previous: "Right" },
	] as const)(
		"goes round with the arrows and chooses as it goes ($direction)",
		async ({ direction, next, previous }) => {
			const { log, focus, press, focused, chosen } = await drawRadios({ direction });
			await focus("small");
			const seen: (string | null)[] = [];
			for (const key of ["Down", next, next, "Up", previous] as const) {
				await press(key);
				seen.push(focused());
				expect(chosen()).toEqual([focused()]);
			}
			expect(seen).toEqual(["medium", "large", "small", "large", "medium"]);
			expect(log).toHaveLength(5);
		},
	);

	it("goes on with Shift held, and passes a disabled radio", async () => {
		const { focus, press, focused, chosen } = await drawRadios({
			sizes: [{ label: "small" }, { label: "medium", disabled: true }, { label: "large" }],
		});
		await focus("small");
		await press("Down", { shift: true });
		expect(focused()).toBe("large");
		expect(chosen()).toEqual(["large"]);
	});

	it("moves the focus alone when the app cancels the choice", async () => {
		const { focus, press, focused, chosen, fieldSays } = await drawRadios({
			value: "small",
			group: { onValueChange: (_next, details) => details.cancel() },
		});
		await focus("small");
		await press("Down");
		expect(focused()).toBe("medium");
		expect(chosen()).toEqual(["small"]);
		expect(fieldSays()).toBe("focused filled");
	});

	describe("a key that moves nothing", () => {
		it.each([
			{ name: "Ctrl and an arrow", raw: "\x1b[1;5B" },
			{ name: "Alt and an arrow", raw: "\x1b[1;3B" },
			{ name: "Page Down", raw: "\x1b[6~" },
		])("($name) chooses no radio that is focused later", async ({ raw }) => {
			const { log, focus, send, dragOff, focused } = await drawRadios();
			await focus("small");
			await send(raw);
			expect(focused()).toBe("small");
			await dragOff("large");
			expect(focused()).toBe("large");
			expect(log).toEqual([]);
		});

		it("(an arrow with one radio alone) chooses it neither then nor when Tab is back on it", async () => {
			const { log, focus, press, focused } = await drawRadios({
				sizes: [{ label: "small" }, { label: "large", disabled: true }],
			});
			await focus("small");
			await press("Down");
			await press("Tab");
			await press("Tab", { shift: true });
			expect(focused()).toBe("small");
			expect(log).toEqual([]);
		});
	});

	describe("is one stop for Tab", () => {
		it("at the chosen radio, else the first that can be chosen", async () => {
			const sizes = [{ label: "small", disabled: true }, { label: "medium" }, { label: "large" }];
			const { props, act, goTo, press, focused } = await drawRadios({ sizes });
			await goTo("before");
			await press("Tab");
			expect(focused()).toBe("medium");
			await press("Tab");
			expect(focused()).toBe("after");
			await goTo("after");
			props.value = "large";
			await act();
			await press("Tab", { shift: true });
			expect(focused()).toBe("large");
			await press("Tab", { shift: true });
			expect(focused()).toBe("before");
		});

		it("that goes past a chosen radio while that is disabled", async () => {
			const { props, act, goTo, press, focused } = await drawRadios({ value: "large" });
			props.sizes = [{ label: "small" }, { label: "medium" }, { label: "large", disabled: true }];
			await act();
			await goTo("before");
			await press("Tab");
			expect(focused()).toBe("small");
			await goTo("before");
			props.sizes = [{ label: "small" }, { label: "medium" }, { label: "large" }];
			await act();
			await press("Tab");
			expect(focused()).toBe("large");
		});

		it("that moves on when its radio goes, and stays when others come", async () => {
			const { props, act, focus, press, focused } = await drawRadios();
			await focus("small");
			await press("Down");
			await focus("before");
			props.value = null;
			props.sizes = [{ label: "small" }, { label: "large" }];
			await act();
			await press("Tab");
			expect(focused()).toBe("large");
			await focus("before");
			props.sizes = [{ label: "tiny" }, { label: "small" }, { label: "large" }];
			await act();
			await press("Tab");
			expect(focused()).toBe("large");
		});

		it("whose arrows go from the focused radio, though the app chose another", async () => {
			const { props, act, focus, press, focused } = await drawRadios({ value: "small" });
			await focus("small");
			props.value = "large";
			await act();
			await press("Down");
			expect(focused()).toBe("medium");
		});
	});
});
