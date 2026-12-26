// Toolbar's keys on a Lynx desktop: the arrows move across buttons, toggles, links and a text field, past an item that
// takes no focus while it is off; the field keeps them until its caret is at an end.
import { fireEvent, hostApp, render, screen } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import ToolbarDemo from "./fixtures/toolbar-demo.svelte";

/** The toolbar on a desktop, and what an arrow moves focus to from the item with `id`. */
async function draw(props: Record<string, unknown> = {}) {
	await render(ToolbarDemo, { systemInfo: { platform: "macOS" }, props });
	let focused = "";
	hostApp.answer("setFocus", (_params, element) => {
		focused = String(element.attribute("data-testid"));
	});
	return async (id: string, key: string) => {
		focused = id;
		await fireEvent(screen.getByTestId(id), "focus", { value: "" });
		await fireEvent(screen.getByTestId(id), "keydown", { key });
		return focused;
	};
}

describe("Toolbar", () => {
	it("moves across its items, past one that takes no focus, and around its ends", async () => {
		const press = await draw();
		const visited = ["undo"];
		for (let step = 0; step < 4; step++) {
			visited.push(await press(visited.at(-1)!, "ArrowRight"));
		}
		expect(visited).toEqual(["undo", "cut", "left", "help", "size"]);
		expect(await press("undo", "ArrowLeft")).toBe("size");
	});

	it("moves up and down when it is vertical", async () => {
		const press = await draw({ orientation: "vertical" });
		expect(await press("undo", "ArrowDown")).toBe("cut");
		expect(await press("undo", "ArrowRight")).toBe("undo");
	});

	it("leaves an arrow to its text field until the caret is at an end", async () => {
		const press = await draw();
		const caretAt = (at: number, value = "12") =>
			fireEvent(screen.getByTestId("size"), "input", {
				value,
				selectionStart: at,
				selectionEnd: at,
			});
		await caretAt(1);
		expect(await press("size", "ArrowLeft")).toBe("size");
		await caretAt(0);
		expect(await press("size", "ArrowLeft")).toBe("help");
	});

	it("keeps an arrow while the caret is inside a text nobody typed", async () => {
		const press = await draw();
		const caretAt = (at: number) =>
			fireEvent(screen.getByTestId("size"), "selection", { selectionStart: at, selectionEnd: at });
		await caretAt(1);
		expect(await press("size", "ArrowRight")).toBe("size");
		await caretAt(2);
		expect(await press("size", "ArrowRight")).toBe("undo");
	});
});
