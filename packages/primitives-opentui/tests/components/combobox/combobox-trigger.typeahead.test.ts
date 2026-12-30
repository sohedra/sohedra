import { describe, expect, it } from "vitest";

import { type AppProps, drawCombobox } from "../../kit/kit-combobox.js";

const FRUIT = ["Apple", "Apricot", "Red apple", "Blackberry", "Banana"];
/** Longer than a name's letters may come apart. */
const PAUSE_MS = 1000;

/** The combobox with its input in the closed popup, and focus on its trigger. */
async function drawClosed(props: AppProps = {}) {
	const combobox = await drawCombobox({ inside: true, items: FRUIT, ...props });
	await combobox.focus("trigger");
	return combobox;
}

describe("Combobox.Trigger", () => {
	describe("a name typed on it while the popup is closed", () => {
		it.each([{ by: "the Root's items" }, { by: "items of its own", rendered: FRUIT }])(
			"chooses its item without opening, with $by",
			async ({ rendered }) => {
				const { log, type, linesOf, listed } = await drawClosed({ rendered });
				await type("r");
				expect(linesOf("value")).toEqual(["Red apple"]);
				expect(listed()).toBeNull();
				expect(log).toEqual(['"Red apple":none']);
			},
		);

		it("can have a Space, which doesn't open the popup", async () => {
			const { type, listed, linesOf } = await drawClosed();
			await type("red a");
			expect(linesOf("value")).toEqual(["Red apple"]);
			expect(listed()).toBeNull();
		});

		it("goes to the next match with the same letter again, from the chosen item", async () => {
			const { type, act, app } = await drawClosed({ value: "Apple" });
			await type("a");
			expect(app.held().value).toBe("Apricot");
			await act(() => new Promise((resolve) => setTimeout(resolve, PAUSE_MS)));
			await type("a");
			expect(app.held().value).toBe("Apple");
		});

		it("passes disabled items the app renders one by one", async () => {
			const { log, type } = await drawClosed({
				rendered: FRUIT,
				itemProps: (name) => ({ disabled: name === "Apple" }),
			});
			await type("a");
			expect(log).toEqual(['"Apricot":none']);
		});

		it("is matched with the names itemToStringLabel gives", async () => {
			const { app, type } = await drawClosed({
				items: [{ id: 1 }, { id: 2 }],
				label: (item) => `No ${(item as { id: number }).id}`,
				root: { itemToStringLabel: ({ id }: { id: number }) => (id === 1 ? "One" : "Two") },
			});
			await type("t");
			expect(app.held().value).toEqual({ id: 2 });
		});

		it("is a new one once focus has left the combobox", async () => {
			const { app, type, press, focused } = await drawClosed();
			await type("b");
			await press("Tab");
			await press("Tab", { shift: true });
			expect(focused()).toBe("trigger");
			await type("a");
			expect(app.held().value).toBe("Apple");
		});

		it("works again after the popup was opened and closed", async () => {
			const { app, type, press, focused } = await drawClosed();
			await press("Enter");
			await press("Escape");
			expect(focused()).toBe("trigger");
			await type("ba");
			expect(app.held().value).toBe("Banana");
		});
	});

	it.each([
		{ name: "read-only", props: { root: { readOnly: true } } },
		{ name: "of several values", props: { root: { multiple: true } } },
		{ name: "of nothing that matches", props: { items: ["Cherry"] } },
	])("chooses nothing by a name typed on that of a combobox $name", async ({ props }) => {
		const { log, type } = await drawClosed(props);
		await type("b");
		expect(log).toEqual([]);
	});
});
