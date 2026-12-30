import { describe, expect, it } from "vitest";

import { drawSelect } from "../../kit/kit-select.svelte.js";
import SelectApp from "./fixtures/select-app.svelte";

describe("Select.Root", () => {
	describe("while read-only", () => {
		const readOnly = { readOnly: true, defaultValue: "apple" };

		it("opens on a click and on a key", async () => {
			const { click, press, listed, chosen } = await drawSelect(SelectApp, { root: readOnly });
			await click("trigger");
			expect(listed()).not.toBeNull();
			expect(chosen()).toEqual(["Apple"]);
			await press("Escape");
			await press("Down");
			expect(listed()).not.toBeNull();
		});

		it("stays a stop for Tab", async () => {
			const { focus, press, focused } = await drawSelect(SelectApp, { root: readOnly });
			await focus("before");
			await press("Tab");
			expect(focused()).toBe("trigger");
		});

		it.each([
			{ name: "that the user opened", props: {} },
			{ name: "that the app holds open", props: { open: true } },
		])("takes no item by a click or a key in a popup $name", async ({ props }) => {
			const { log, click, press, focused, listed, label } = await drawSelect(SelectApp, {
				...props,
				root: readOnly,
			});
			if (listed() === null) {
				await click("trigger");
			}
			await click("item Banana");
			expect(focused()).toBe("item Banana");
			await press("Enter");
			expect(listed()).not.toBeNull();
			expect(label()).toBe("apple");
			expect(log.filter((entry) => entry.includes("item-press"))).toEqual([]);
		});
	});

	describe("while disabled, in a popup the app holds open", () => {
		it("takes no item pressed, and runs none of the items' handlers", async () => {
			const pressed: string[] = [];
			const { log, click, press, focus, listed, label } = await drawSelect(SelectApp, {
				open: true,
				root: { disabled: true, defaultValue: "apple" },
				items: ["Apple", "Banana"].map((name) => ({
					value: name.toLowerCase(),
					label: name,
					props: { onPress: () => void pressed.push(name) },
				})),
			});
			await click("item Banana");
			await focus("item Banana");
			await press("Enter");
			expect(listed()).not.toBeNull();
			expect(label()).toBe("apple");
			expect(pressed).toEqual([]);
			expect(log).toEqual([]);
		});
	});
});
