import { describe, expect, it } from "vitest";

import { chosen, drawDesktop, type RadioGroupPageProps } from "../../kit/kit-radio-group.js";
import { byId } from "../../kit/kit-screen.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

/** Presses `keys` one after another, and gives what has the focus after each. */
async function walk(keys: readonly string[], props: RadioGroupPageProps = {}, start = "small") {
	const page = await drawDesktop(props, start);
	const path: (string | null)[] = [];
	for (const key of keys) {
		await page.desktop.press(key);
		await later();
		path.push(page.desktop.focused);
	}
	return { ...page, path };
}

describe("Arrows in a group of radios on a desktop", () => {
	it("choose the radio they go to, along both axes and around the ends", async () => {
		const { log, path } = await walk([
			"ArrowDown",
			"ArrowRight",
			"ArrowDown",
			"ArrowUp",
			"ArrowLeft",
		]);
		expect(path).toEqual(["medium", "large", "small", "large", "medium"]);
		expect(chosen()).toEqual(["medium"]);
		expect(log).toEqual(path.map((size) => `"${size}" none`));
	});

	it("go the other way from right to left, but not up and down", async () => {
		const { path } = await walk(["ArrowLeft", "ArrowRight", "ArrowDown"], { direction: "rtl" });
		expect(path).toEqual(["medium", "small", "medium"]);
	});

	it("pass over a radio that is off, by itself or by its item", async () => {
		for (const props of [{ off: ["medium"] }, { itemOff: ["medium"] }]) {
			const { path, unmount } = await walk(["ArrowDown", "ArrowDown"], props);
			expect(path).toEqual(["large", "small"]);
			unmount();
		}
	});

	it("only move the focus in a read-only group", async () => {
		const { log, path } = await walk(["ArrowDown"], { readOnly: true, value: "small" });
		expect([path, chosen(), log]).toEqual([["medium"], ["small"], []]);
	});

	it("only move the focus when the app cancels the change", async () => {
		const { path } = await walk(["ArrowDown", "ArrowDown"], {
			value: "small",
			onValueChange: (_next, details) => details.cancel(),
		});
		expect([path, chosen()]).toEqual([["medium", "large"], ["small"]]);
	});

	it("do nothing once the app's own handler stops them", async () => {
		const onkeydown = (event: { preventSohedraHandler(): void }) => event.preventSohedraHandler();
		const { log, path } = await walk(["ArrowDown", " "], { radio: { onkeydown } });
		expect([path, log]).toEqual([["small", "small"], []]);
	});

	it("follow the radios as they come and go", async () => {
		const { desktop, rerender } = await drawDesktop({ sizes: ["small", "large"] });
		await rerender({ sizes: ["small", "medium", "large"] });
		await desktop.press("ArrowDown");
		await later();
		expect(desktop.focused).toBe("medium");
		await rerender({ sizes: ["small", "medium"] });
		await desktop.press("ArrowDown");
		await later();
		expect(desktop.focused).toBe("small");
	});
});

describe("The other keys of a radio on a desktop", () => {
	it("choose it with Space, once", async () => {
		const { log, desktop } = await drawDesktop({}, "medium");
		await desktop.press(" ");
		await desktop.press(" ", { repeat: true });
		expect([chosen(), log]).toEqual([["medium"], ['"medium" none']]);
	});

	it("neither choose it nor submit its form with Enter", async () => {
		const { log, desktop } = await drawDesktop();
		await desktop.press("Enter");
		expect([chosen(), log]).toEqual([[], []]);
	});

	it("reach it only while it isn't off", async () => {
		const { rerender } = await drawDesktop({ off: ["small"] }, "medium");
		const focusable = () => ["small", "medium"].map((id) => byId(id).attribute("focusable"));
		expect(focusable()).toEqual([false, true]);
		await rerender({ disabled: true });
		expect(focusable()).toEqual([false, false]);
	});
});

it("The focus on a radio chooses nothing by itself, also after an arrow", async () => {
	const { desktop, log } = await walk(["ArrowDown"], { value: "small" });
	log.length = 0;
	await desktop.press("Home");
	await desktop.focus(byId("large"));
	await later();
	await desktop.focus(byId("submit"));
	await desktop.focus(byId("small"));
	await later();
	expect([chosen(), log]).toEqual([["medium"], []]);
});
