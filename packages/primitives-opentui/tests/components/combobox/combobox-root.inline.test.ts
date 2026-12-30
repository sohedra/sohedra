import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import { drawScreen } from "../../kit/kit-screen.svelte.js";
import ComboboxInline from "./fixtures/combobox-inline.svelte";

const COMMANDS = ["Open", "Rename", "Close"];

async function draw(props: ComponentProps<typeof ComboboxInline> = {}) {
	const screen = await drawScreen(ComboboxInline, props);
	const lines = () => screen.linesOf("list") ?? [];
	const marked = (mark: string) =>
		lines()
			.filter((line) => line.includes(mark))
			.map((line) => line.replace(/[›✓]/g, "").trim());
	return {
		...screen,
		names: () => lines().map((line) => line.replace(/[›✓]/g, "").trim()),
		highlighted: () => marked("›"),
		chosen: () => marked("✓"),
	};
}

describe("Combobox.Root with `inline`", () => {
	it("shows its list on the page, which is filtered, browsed and chosen from by keys", async () => {
		const { log, names, focus, type, press, highlighted, chosen, focused, textIn } = await draw();
		expect(names()).toEqual(COMMANDS);
		await focus("input");
		await type("e");
		expect(names()).toEqual(COMMANDS);
		await type("n");
		expect(names()).toEqual(["Open", "Rename"]);
		await press("Down");
		await press("Down");
		expect(highlighted()).toEqual(["Rename"]);
		await press("Enter");
		expect(log[0]).toBe("Rename:item-press");
		expect(focused()).toBe("input");
		expect(chosen()).toEqual(["Rename"]);
		expect(textIn("input")).toBe("");
	});

	it("submits the form around it by Enter with nothing highlighted", async () => {
		const { log, focus, press } = await draw({ inForm: true });
		await focus("input");
		await press("Enter");
		expect(log).toEqual(["submit"]);
	});

	it("hears the arrows of a control in an item, and the input has the keys again", async () => {
		const { focus, press, highlighted, focused } = await draw({ removable: true });
		await focus("remove Rename");
		await press("Down");
		expect(highlighted()).toHaveLength(1);
		expect(focused()).toBe("input");
	});

	it("is chosen from by the mouse, which highlights what it is on", async () => {
		const { log, hover, click, highlighted } = await draw();
		await hover("item Close");
		expect(highlighted()).toEqual(["Close"]);
		await click("item Close");
		expect(log[0]).toBe("Close:item-press");
	});

	it("gives its input focus as Combobox.Clear is pressed", async () => {
		const { log, focus, click, focused } = await draw({
			root: { open: false, defaultValue: "Open" },
		});
		await focus("after");
		await click("clear", 0);
		expect(log).toEqual(["null:clear-press"]);
		expect(focused()).toBe("input");
	});

	it("puts its highlight aside while focus is elsewhere", async () => {
		const { focus, press, highlighted } = await draw();
		await focus("input");
		await press("Down");
		expect(highlighted()).toEqual(["Open"]);
		await focus("after");
		expect(highlighted()).toEqual([]);
		await focus("input");
		expect(highlighted()).toEqual(["Open"]);
	});

	it("says that nothing is found", async () => {
		const { focus, type, linesOf } = await draw();
		await focus("input");
		await type("zz");
		expect(linesOf("empty")).toEqual(["Nothing"]);
	});

	describe("in a dialog", () => {
		it("leaves Escape to that, and starts over on its next opening", async () => {
			const { log, app, act, focused, type, press, linesOf, names, highlighted, textIn } =
				await draw({ inDialog: true });
			expect(focused()).toBe("input");
			await type("n");
			await press("Down");
			log.length = 0;
			await press("Escape");
			expect(linesOf("dialog")).toBeNull();
			expect(log).toEqual(["dialog:false:escape-key"]);
			await act(() => app.setOpen(true));
			expect(names()).toEqual(COMMANDS);
			expect(highlighted()).toEqual([]);
			expect(textIn("input")).toBe("");
		});

		it("leaves Escape to that with a value too, whatever its own `open`", async () => {
			const { linesOf, press } = await draw({
				inDialog: true,
				root: { open: false, defaultValue: "Rename" },
			});
			await press("Escape");
			expect(linesOf("dialog")).toBeNull();
		});

		it("keeps focus with the input as an item is pressed", async () => {
			const { log, click, focused } = await draw({
				inDialog: true,
				root: { multiple: true } as object,
			});
			await click("item Rename");
			expect(log).toEqual(["Rename:item-press"]);
			expect(focused()).toBe("input");
		});

		it("tells that nothing is highlighted as that closes, also when it stays mounted", async () => {
			const heard: unknown[] = [];
			const { app, act, press, type, highlighted } = await draw({
				inDialog: true,
				keepMounted: true,
				root: { onItemHighlighted: (value) => void heard.push(value) },
			});
			await type("n");
			await press("Down");
			await press("Escape");
			expect(heard).toEqual(["Open", undefined]);
			await act(() => app.setOpen(true));
			expect(highlighted()).toEqual([]);
			await press("Down");
			expect(highlighted()).toEqual(["Open"]);
		});

		it("closes that with a choice", async () => {
			const { log, press, linesOf, focused } = await draw({ inDialog: true });
			await press("Down");
			await press("Enter");
			expect(linesOf("dialog")).toBeNull();
			expect(log).toEqual(["Open:item-press", "false:item-press"]);
			expect(focused()).toBe("commands");
		});
	});
});
